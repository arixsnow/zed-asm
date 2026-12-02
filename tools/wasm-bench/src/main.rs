// SPDX-License-Identifier: MIT

use std::env;
use std::fs;
use std::io::ErrorKind;
use std::ops::Range;
use std::path::Path;
use std::process::ExitCode;
use std::time::{Duration, Instant};

use tree_sitter::{
    InputEdit, Language, Parser, Point, Query, QueryCursor, StreamingIterator, Tree, WasmStore,
    wasmtime,
};
use tree_sitter_language::LanguageFn;

const MATCH_LIMIT: u32 = 64;
const MAX_BYTES_TO_QUERY: usize = 16 * 1024;
const CHUNK_ROWS: usize = 50;
const CURSOR_SAMPLES: usize = 1000;

#[derive(Clone, Copy)]
enum Span {
    Chunk,
    Row,
    Cursor,
    File,
}

struct QueryKind {
    name: &'static str,
    captures: bool,
    span: Span,
    containing: bool,
}

const QUERY_KINDS: [QueryKind; 10] = [
    QueryKind { name: "highlights", captures: true, span: Span::Chunk, containing: false },
    QueryKind { name: "brackets", captures: false, span: Span::Chunk, containing: true },
    QueryKind { name: "indents", captures: false, span: Span::Row, containing: true },
    QueryKind { name: "overrides", captures: false, span: Span::Cursor, containing: true },
    QueryKind { name: "outline", captures: false, span: Span::Cursor, containing: false },
    QueryKind { name: "textobjects", captures: false, span: Span::Cursor, containing: false },
    QueryKind { name: "injections", captures: false, span: Span::Row, containing: false },
    QueryKind { name: "outline", captures: false, span: Span::File, containing: false },
    QueryKind { name: "textobjects", captures: false, span: Span::File, containing: false },
    QueryKind { name: "injections", captures: false, span: Span::File, containing: false },
];

struct Edited {
    text: Vec<u8>,
    edit: InputEdit,
}

fn milliseconds(mut samples: Vec<Duration>) -> f64 {
    samples.sort();
    samples[samples.len() / 2].as_secs_f64() * 1000.0
}

fn native_language(library: &libloading::Library, grammar: &str) -> Result<Language, String> {
    let symbol = format!("tree_sitter_{grammar}");
    let function = unsafe {
        library
            .get::<unsafe extern "C" fn() -> *const ()>(symbol.as_bytes())
            .map_err(|error| format!("{symbol}: {error}"))?
    };
    Ok(Language::new(unsafe { LanguageFn::from_raw(*function) }))
}

fn middle_edit(text: &[u8]) -> Edited {
    let line_ends: Vec<usize> = text
        .iter()
        .enumerate()
        .filter(|&(_, &byte)| byte == b'\n')
        .map(|(index, _)| index)
        .collect();
    let row = line_ends.len() / 2;
    let start = if row == 0 { 0 } else { line_ends[row - 1] + 1 };
    let mut edited = Vec::with_capacity(text.len() + 1);
    edited.extend_from_slice(&text[..start]);
    edited.push(b' ');
    edited.extend_from_slice(&text[start..]);
    Edited {
        text: edited,
        edit: InputEdit {
            start_byte: start,
            old_end_byte: start,
            new_end_byte: start + 1,
            start_position: Point::new(row, 0),
            old_end_position: Point::new(row, 0),
            new_end_position: Point::new(row, 1),
        },
    }
}

fn parse(parser: &mut Parser, text: &[u8], old: Option<&Tree>) -> Result<Tree, String> {
    parser.parse(text, old).ok_or_else(|| "the parse was cancelled".to_string())
}

fn parse_time(parser: &mut Parser, text: &[u8], runs: usize) -> Result<f64, String> {
    let mut samples = Vec::with_capacity(runs);
    for _ in 0..runs {
        let start = Instant::now();
        parse(parser, text, None)?;
        samples.push(start.elapsed());
    }
    Ok(milliseconds(samples))
}

fn edit_time(parser: &mut Parser, text: &[u8], runs: usize) -> Result<f64, String> {
    let edited = middle_edit(text);
    let mut samples = Vec::with_capacity(runs);
    for _ in 0..runs {
        let mut tree = parse(parser, text, None)?;
        tree.edit(&edited.edit);
        let start = Instant::now();
        parse(parser, &edited.text, Some(&tree))?;
        samples.push(start.elapsed());
    }
    Ok(milliseconds(samples))
}

fn compile_time(grammar: &str, module: &[u8], runs: usize) -> Result<f64, String> {
    let mut samples = Vec::with_capacity(runs);
    for _ in 0..runs {
        let engine =
            wasmtime::Engine::new(&wasmtime::Config::new()).map_err(|error| error.to_string())?;
        let mut store = WasmStore::new(&engine).map_err(|error| error.to_string())?;
        let start = Instant::now();
        store.load_language(grammar, module).map_err(|error| error.to_string())?;
        samples.push(start.elapsed());
    }
    Ok(milliseconds(samples))
}

fn row_starts(text: &[u8]) -> Vec<usize> {
    let mut starts = vec![0];
    starts.extend(
        text.iter()
            .enumerate()
            .filter(|&(index, &byte)| byte == b'\n' && index + 1 < text.len())
            .map(|(index, _)| index + 1),
    );
    starts
}

fn label(kind: &QueryKind) -> String {
    match kind.span {
        Span::File => format!("{}/file", kind.name),
        _ => kind.name.to_string(),
    }
}

fn spans(span: Span, starts: &[usize], length: usize) -> Vec<Range<usize>> {
    let row_end = |row: usize| starts.get(row).copied().unwrap_or(length);
    match span {
        Span::File => vec![0..length],
        Span::Chunk => (0..starts.len())
            .step_by(CHUNK_ROWS)
            .map(|row| starts[row]..row_end(row + CHUNK_ROWS))
            .collect(),
        Span::Row | Span::Cursor => {
            let step = starts.len().div_ceil(CURSOR_SAMPLES);
            (0..starts.len())
                .step_by(step)
                .map(|row| match span {
                    Span::Row => starts[row]..row_end(row + 1),
                    _ => starts[row].saturating_sub(1)..(starts[row] + 1).min(length),
                })
                .collect()
        }
    }
}

fn query_time(
    query: &Query,
    tree: &Tree,
    text: &[u8],
    kind: &QueryKind,
    range: &Range<usize>,
    runs: usize,
) -> Duration {
    let mut fastest = Duration::MAX;
    for _ in 0..runs {
        let mut cursor = QueryCursor::new();
        cursor.set_match_limit(MATCH_LIMIT);
        if kind.containing {
            let start = ((range.start + range.end) / 2).saturating_sub(MAX_BYTES_TO_QUERY / 2);
            cursor.set_containing_byte_range(start..start + MAX_BYTES_TO_QUERY);
        }
        cursor.set_byte_range(range.clone());
        let start = Instant::now();
        if kind.captures {
            let mut captures = cursor.captures(query, tree.root_node(), text);
            while captures.next().is_some() {}
        } else {
            let mut matches = cursor.matches(query, tree.root_node(), text);
            while matches.next().is_some() {}
        }
        fastest = fastest.min(start.elapsed());
    }
    fastest
}

fn queries(arguments: &[String]) -> Result<(), String> {
    let [grammar, native_path, runs, query_directory, inputs @ ..] = arguments else {
        return Err(
            "usage: wasm-bench queries GRAMMAR NATIVE.so RUNS QUERY_DIRECTORY INPUT...".to_string()
        );
    };
    let runs: usize = runs.parse().map_err(|_| format!("RUNS is not a count: {runs}"))?;
    if runs == 0 || inputs.is_empty() {
        return Err("RUNS must be positive and at least one INPUT is needed".to_string());
    }
    let library = unsafe { libloading::Library::new(native_path) }
        .map_err(|error| format!("{native_path}: {error}"))?;
    let language = native_language(&library, grammar)?;
    let mut parser = Parser::new();
    parser.set_language(&language).map_err(|error| error.to_string())?;
    for input in inputs {
        let text = fs::read(input).map_err(|error| format!("{input}: {error}"))?;
        let tree = parse(&mut parser, &text, None)?;
        let starts = row_starts(&text);
        for kind in &QUERY_KINDS {
            let path = Path::new(query_directory).join(format!("{}.scm", kind.name));
            let source = match fs::read_to_string(&path) {
                Ok(source) => source,
                Err(error) if error.kind() == ErrorKind::NotFound => continue,
                Err(error) => return Err(format!("{}: {error}", path.display())),
            };
            let query = Query::new(&language, &source)
                .map_err(|error| format!("{}: {error}", path.display()))?;
            let mut times: Vec<Duration> = spans(kind.span, &starts, text.len())
                .iter()
                .map(|range| query_time(&query, &tree, &text, kind, range, runs))
                .collect();
            times.sort();
            println!(
                "query {} {input} {} {:.1} {:.1}",
                label(kind),
                times.len(),
                times[times.len() / 2].as_secs_f64() * 1e6,
                times[times.len() - 1].as_secs_f64() * 1e6,
            );
        }
    }
    Ok(())
}

fn run(arguments: &[String]) -> Result<(), String> {
    if let [command, rest @ ..] = arguments
        && command == "queries"
    {
        return queries(rest);
    }
    let [grammar, module_path, native_path, runs, inputs @ ..] = arguments else {
        return Err("usage: wasm-bench GRAMMAR MODULE.wasm NATIVE.so RUNS INPUT...".to_string());
    };
    let runs: usize = runs.parse().map_err(|_| format!("RUNS is not a count: {runs}"))?;
    if runs == 0 || inputs.is_empty() {
        return Err("RUNS must be positive and at least one INPUT is needed".to_string());
    }
    let module = fs::read(module_path).map_err(|error| format!("{module_path}: {error}"))?;
    println!("module {}", module.len());
    println!("compile {:.3}", compile_time(grammar, &module, runs)?);

    let engine =
        wasmtime::Engine::new(&wasmtime::Config::new()).map_err(|error| error.to_string())?;
    let mut store = WasmStore::new(&engine).map_err(|error| error.to_string())?;
    let wasm_language = store.load_language(grammar, &module).map_err(|error| error.to_string())?;
    let mut wasm = Parser::new();
    wasm.set_wasm_store(store).map_err(|error| error.to_string())?;
    wasm.set_language(&wasm_language).map_err(|error| error.to_string())?;

    let library = unsafe { libloading::Library::new(native_path) }
        .map_err(|error| format!("{native_path}: {error}"))?;
    let mut native = Parser::new();
    native
        .set_language(&native_language(&library, grammar)?)
        .map_err(|error| error.to_string())?;

    for input in inputs {
        let text = fs::read(input).map_err(|error| format!("{input}: {error}"))?;
        println!(
            "input {input} {} {:.3} {:.3} {:.3} {:.3}",
            text.len(),
            parse_time(&mut wasm, &text, runs)?,
            parse_time(&mut native, &text, runs)?,
            edit_time(&mut wasm, &text, runs)?,
            edit_time(&mut native, &text, runs)?,
        );
    }
    Ok(())
}

fn main() -> ExitCode {
    let arguments: Vec<String> = env::args().skip(1).collect();
    match run(&arguments) {
        Ok(()) => ExitCode::SUCCESS,
        Err(message) => {
            eprintln!("wasm-bench: {message}");
            ExitCode::FAILURE
        }
    }
}
