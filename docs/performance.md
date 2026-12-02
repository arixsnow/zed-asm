# Performance

## Cost

`bun run bench` measures each grammar on two inputs of about 600 KB, with tree-sitter 0.27 and the
median of seven runs. `basics` is compiler-style functions. `fixtures` is every fixture of the
grammar joined, with `.att_syntax` after each x86 fixture, because every fixture starts in AT&T
mode. Times are milliseconds for the whole file and depend on the machine. Zed runs most queries on
the visible rows only.

| Grammar         | Input    | Parse | Edit | brackets | highlights | indents | injections | outline | overrides | textobjects | States | parser.c (MB) |
| --------------- | -------- | ----- | ---- | -------- | ---------- | ------- | ---------- | ------- | --------- | ----------- | ------ | ------------- |
| `asm_auto`      | basics   | 57.6  | 2.1  | 21.7     | 33.1       | 27.2    | 21.4       | 25.1    | 22.3      | 24.2        | 6473   | 6.8           |
| `asm_auto`      | fixtures | 87.2  | 1.3  | 37.8     | 50.7       | 44.2    | 35.8       | 40.5    | 37.5      | 39.3        | 6473   | 6.8           |
| `asm_arm`       | basics   | 53.6  | 1.4  | 20.0     | 29.4       | 24.7    | 19.9       | 23.1    | 20.6      | 21.8        | 2823   | 2.9           |
| `asm_arm`       | fixtures | 90.9  | 1.2  | 40.0     | 52.5       | 46.3    | 37.8       | 42.2    | 39.1      | 41.2        | 2823   | 2.9           |
| `asm_arm_apple` | basics   | 53.6  | 2.4  | 20.5     | 30.6       | 25.0    | 19.9       | 23.1    | 21.0      | 22.4        | 2730   | 2.8           |
| `asm_arm_apple` | fixtures | 83.3  | 1.2  | 36.8     | 49.0       | 43.5    | 34.7       | 39.5    | 35.7      | 38.6        | 2730   | 2.8           |
| `asm_x86_gas`   | basics   | 59.6  | 2.1  | 22.3     | 33.9       | 27.8    | 22.1       | 25.9    | 22.7      | 24.4        | 4150   | 4.3           |
| `asm_x86_gas`   | fixtures | 85.4  | 1.3  | 36.9     | 49.2       | 42.5    | 34.9       | 40.0    | 36.2      | 38.2        | 4150   | 4.3           |
| `asm_x86_nasm`  | basics   | 62.5  | 4.3  | 22.7     | 31.4       | 28.1    | -          | 24.3    | 22.9      | 25.0        | 4543   | 5.9           |
| `asm_x86_nasm`  | fixtures | 92.7  | 2.6  | 39.8     | 51.8       | 46.7    | -          | 42.1    | 38.2      | 42.3        | 4543   | 5.9           |

Edit is a one-character edit and its reparse. `check:budgets` holds the parse cost in CI
([checks.md](checks.md#budgets)).

## Wasm

Zed runs each grammar as a wasm module. `bun run bench:wasm` ([checks.md](checks.md#zed)) times what
Zed does with it, at the tree-sitter revision and wasmtime version Zed pins, on the inputs of
`bun run bench` and a machine with 16 cores. Compile is the wasmtime compile of the module, which
Zed repeats on every launch when it first opens a file of the language. Parse and edit are
milliseconds, in wasm and with the native library of the same revision.

| Grammar         | Input    | Module (MB) | Compile | Parse (wasm) | Parse (native) | Ratio | Edit (wasm) | Edit (native) |
| --------------- | -------- | ----------- | ------- | ------------ | -------------- | ----- | ----------- | ------------- |
| `asm_auto`      | basics   | 1.45        | 20.4    | 91.1         | 58.0           | 1.57  | 0.03        | 0.02          |
| `asm_auto`      | fixtures | 1.45        | 20.4    | 128.5        | 90.8           | 1.42  | 0.03        | 0.02          |
| `asm_arm`       | basics   | 0.61        | 18.2    | 85.5         | 55.4           | 1.54  | 0.03        | 0.02          |
| `asm_arm`       | fixtures | 0.61        | 18.2    | 135.8        | 97.4           | 1.39  | 0.03        | 0.02          |
| `asm_arm_apple` | basics   | 0.58        | 18.3    | 83.0         | 55.0           | 1.51  | 0.03        | 0.02          |
| `asm_arm_apple` | fixtures | 0.58        | 18.3    | 120.0        | 86.8           | 1.38  | 0.03        | 0.02          |
| `asm_x86_gas`   | basics   | 0.83        | 18.8    | 95.1         | 61.0           | 1.56  | 0.03        | 0.02          |
| `asm_x86_gas`   | fixtures | 0.83        | 18.8    | 124.8        | 88.2           | 1.41  | 0.03        | 0.02          |
| `asm_x86_nasm`  | basics   | 0.85        | 16.5    | 94.8         | 64.5           | 1.47  | 0.03        | 0.02          |
| `asm_x86_nasm`  | fixtures | 0.85        | 16.5    | 137.3        | 96.8           | 1.42  | 0.03        | 0.02          |

Wasm parses at 1.4 to 1.6 times the native time. A module's compile time follows its code. The
parse tables are data and cost nothing to compile, but every pointer stored in data costs code. A
position-independent wasm module patches each pointer when it loads, in a function the linker
writes (`__wasm_apply_data_relocs`). The word dictionaries therefore hold no pointer
([Rules](#rules)). With a pointer per word, the Assembly module held 279 KB of that function and
compiled in 125 milliseconds.

## Queries

Zed runs each query on part of the file. `bun run bench:queries` ([checks.md](checks.md#zed)) times
each query as Zed calls it, with tree-sitter at the revision Zed pins and a match limit of 64, on
the inputs of `bun run bench`. Highlights and brackets run per chunk of 50 rows, as Zed caches them.
Indents run on one row inside a 16 KB containing range, as `suggest_autoindents` sets it. Overrides,
the breadcrumbs' outline query and text objects run at the cursor. Injections run on the range each
parse changes, here one row. NASM has no injections query. Times are microseconds per call, the
median with the slowest call in parentheses, each the fastest of seven runs.

| Grammar         | Input    | highlights   | brackets    | indents     | overrides | outline   | textobjects | injections |
| --------------- | -------- | ------------ | ----------- | ----------- | --------- | --------- | ----------- | ---------- |
| `asm_auto`      | basics   | 64.3 (66.3)  | 35.6 (36.6) | 5.3 (6.1)   | 2.8 (3.7) | 3.2 (4.2) | 4.8 (8.9)   | 3.1 (3.7)  |
| `asm_auto`      | fixtures | 74.9 (131.4) | 47.3 (89.2) | 11.4 (28.9) | 2.9 (3.5) | 3.4 (4.2) | 11.3 (26.2) | 3.4 (5.3)  |
| `asm_arm`       | basics   | 81.5 (84.5)  | 48.4 (50.8) | 5.1 (6.9)   | 2.9 (3.2) | 3.3 (3.6) | 4.7 (7.8)   | 3.3 (4.9)  |
| `asm_arm`       | fixtures | 76.3 (128.8) | 49.6 (90.0) | 13.8 (28.6) | 2.9 (4.3) | 3.3 (4.8) | 13.0 (25.8) | 3.7 (5.1)  |
| `asm_arm_apple` | basics   | 76.5 (80.4)  | 43.7 (45.7) | 4.3 (7.6)   | 2.7 (3.8) | 3.1 (4.4) | 3.7 (6.3)   | 2.8 (4.2)  |
| `asm_arm_apple` | fixtures | 65.6 (107.1) | 41.3 (71.2) | 11.5 (15.3) | 2.9 (5.9) | 3.4 (6.7) | 10.6 (17.4) | 3.6 (6.0)  |
| `asm_x86_gas`   | basics   | 64.9 (67.0)  | 37.0 (38.1) | 5.3 (6.1)   | 2.9 (3.7) | 3.3 (4.2) | 4.8 (9.1)   | 3.1 (3.8)  |
| `asm_x86_gas`   | fixtures | 78.0 (107.7) | 51.4 (69.7) | 9.8 (17.9)  | 2.9 (6.0) | 3.4 (6.8) | 8.5 (18.5)  | 3.4 (7.1)  |
| `asm_x86_nasm`  | basics   | 46.2 (48.6)  | 29.3 (31.5) | 4.1 (4.6)   | 2.7 (3.4) | 3.1 (3.9) | 3.8 (5.7)   | -          |
| `asm_x86_nasm`  | fixtures | 67.8 (111.2) | 43.8 (75.4) | 16.0 (36.3) | 3.2 (5.2) | 3.6 (6.6) | 14.8 (33.7) | -          |

Each of these calls costs the same at any file length. A comment block is one node
([grammar.md](grammar.md#comments)), so the comment text object matches one node at the cursor, as
in Zed's C. The function object walks the statements of the label block at the cursor once.

Three calls cover the whole file. The outline panel runs the outline query over it. Folding the
function bodies runs the text objects over it, and the vim motions `]m`, `]/` and `]]` run them from
the cursor to one end of the file with a depth limit. The first parse runs the injections over it,
and later parses only over the ranges they change. Times are milliseconds per call, the fastest of
seven runs.

| Grammar         | Input    | `outline/file` | `textobjects/file` | `injections/file` |
| --------------- | -------- | -------------- | ------------------ | ----------------- |
| `asm_auto`      | basics   | 23.6           | 21.9               | 20.0              |
| `asm_auto`      | fixtures | 39.5           | 37.8               | 34.3              |
| `asm_arm`       | basics   | 21.5           | 20.0               | 18.3              |
| `asm_arm`       | fixtures | 40.8           | 39.2               | 35.6              |
| `asm_arm_apple` | basics   | 21.2           | 20.0               | 18.4              |
| `asm_arm_apple` | fixtures | 37.8           | 36.6               | 32.7              |
| `asm_x86_gas`   | basics   | 24.8           | 22.6               | 20.7              |
| `asm_x86_gas`   | fixtures | 38.8           | 36.8               | 33.4              |
| `asm_x86_nasm`  | basics   | 23.1           | 23.3               | -                 |
| `asm_x86_nasm`  | fixtures | 40.6           | 40.6               | -                 |

A call over the whole file visits every node of the tree, so its cost follows the number of nodes.
The fixtures hold more operands per line than the basics, and cost more per KB.

## Edits

Every function is one `label_block`, which tree-sitter reuses whole after an edit. A label block is
reused whole only if its label was read in a parse state that lexes the same tokens as the state the
parser is in when it meets the block again. The label is read at a statement start inside the block
before it, so statements and label blocks form one list, and the state after a block takes what a
statement start takes. An edit lexes the same 2 to 7 tokens whatever the size of the file, which
`test/performance/performance.test.ts` checks at two sizes.

The generator keeps the ambiguity of a `repeat` in the parse table as a second action the runtime
never takes. tree-sitter 0.27, which `bun run bench` uses, never reuses whole a node reduced beside
a second action. After an edit it walks a list one element at a time, through the statements
outside label blocks, the label blocks and the statements of the edited block, at about 0.5
microseconds an element, which the Edit column of [Cost](#cost) shows. tree-sitter reuses such
nodes since 84cdfbcf and d3f46095 (2026-11-15), and the revision Zed pins has them, so the same
edit there costs about 0.03 milliseconds ([Wasm](#wasm)).

## Rules

These rules keep the parse and edit cost down:

- No grammar declares a word token ([arm.md](arm.md#keywords)).
- Each statement and the newline or `;` after it form one node. After an edit tree-sitter reuses a
  node only if its first token was read in the same parse state as before. A node that starts with
  its statement meets that, and one that starts with a newline does not, because that newline was
  read in the middle of the statement before it.
- The end of the file is a terminator token, not an optional last line without one. Every statement
  then has one context, and a label cannot follow a statement (`nop main:`).
- Rules that only name a choice (`_line_content`, `_statement`, `_mnemonic`, `_operand`, `_value`,
  `_symbol`) are inlined. `_mnemonic` alone saves a node per instruction.
- A block's header is a rule of its own. tree-sitter turns every `optional` and `choice` in a rule
  into separate productions, and a body after an inline header is copied for each header shape.
- Every kind of block has its own closer, so `.endif` cannot close a macro. Headers end like any
  statement, so their expressions share the states of instruction operands, and all blocks share one
  body rule.
- Local labels are a node, so the queries run no regular expression per label.
- A missing expression is one more alternative of `_expression`, which lets every operator, `(`, `#`
  and `$` share one parse state for it.
- A run of C calls before an operand is one hidden rule, and a plain operand stays inline. The call
  forms of typed slots are two hidden rules shared by every instruction with typed slots.
- Text objects capture only the first and the last child of a function or macro body
  (`. (_) @function.inside (_)? @function.inside .`). Zed joins the captures of one match into one
  range, the same range that capturing every child gives. `(_)* @function.inside` keeps a
  tree-sitter candidate per child.
- A pp-number is a number token followed by glued text, which keeps the lexers small.
- Numbers are scanner tokens, read through generated tables ([scanner.md](scanner.md#numbers)).
  tree-sitter generate compiles `parser.c` with optimization off (`#pragma GCC optimize ("O0")` and
  its clang and MSVC forms) when the main lexer has more than 300 states. Without the number forms
  the main lexers have 142 to 210 states, and `test/unit/budgets.test.ts` fails when a `parser.c`
  holds the pragma.
- The instruction word is a scanner token, because it tells `movl` from a macro call such as
  `SAVE_ALL`. tree-sitter allocates every token an external scanner returns on the heap.

The scanner rules:

- The state serializes to zero bytes while it holds its initial values
  ([scanner.md](scanner.md#state)), so no token before the first mode line, open call or end of
  input stores state.
- The scanner reads past a line end only across a join, through a `/*` comment, and inside a C macro
  call, where it reads the first character after the line end and its blanks.
- It asks for the column only where a token must start its line, for a `/`, `#`, `@` or `;` at a
  statement start, a `%` word in NASM, and at a join, to know whether only blanks precede it on its
  line. It never asks during error recovery. tree-sitter lexes again a token that asked for the
  column after an edit before it on its line.
- It reads a word once and looks it up once in its language's dictionary
  ([scanner.md](scanner.md#generated-tables)). One hash, two reads and one compare give every role
  the word has, and the entry is passed to each check that needs it.
- The word dictionaries keep every name in one character array, `WORD_TEXT`, and an entry holds
  the offset of its name. A pointer per word would add a load-time patch per word to each wasm
  module, about 25,000 in Assembly, and wasmtime compiles that code on every Zed launch.
- A word is looked up only where a check applies to it. ARM (Apple), which has no suffix relocations
  and no x86 registers, reads no word after a `(`.
- Tokens the scanner tests as a set are one run of `EXTERNALS`, so a test reads that run of the
  valid array 8 bytes at a time. The statement keywords, the instruction tokens and `_macro_name`
  form one run (`STATEMENT_KEYWORDS` in `define-grammar.js`), and one range compare tells whether a
  token starts a statement. The closing tokens form another, in their order of priority
  (`CLOSING_TOKENS`), which every scan call tests. A new token of either set goes in its list, and
  `test/unit/define-grammar.test.ts` fails if a scanner range differs from it.

## Limits

- Error recovery is slower than parsing valid code, 0.4 to 2 MB/s on garbage against about 10 MB/s,
  and stays linear. It is slowest in NASM, whose identifiers may start with `?` or `$` and contain
  `#`, `@`, `~` and `$`, so recovery finds plausible statement starts inside garbage.

The indents query is linear. Each `body` is one node that a pattern matches alone, and tree-sitter
keeps no candidate open while it walks the lines inside a block.
