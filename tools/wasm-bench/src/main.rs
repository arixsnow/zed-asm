// SPDX-License-Identifier: MIT

use std::env;
use std::fs;
use std::process::ExitCode;
use std::time::{Duration, Instant};

use tree_sitter::{InputEdit, Language, Parser, Point, Tree, WasmStore, wasmtime};
use tree_sitter_language::LanguageFn;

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

fn run(arguments: &[String]) -> Result<(), String> {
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
