# Grammar

The five languages ([languages.md](languages.md)) are built from one manifest and one set of grammar
modules. A rule is written once and reaches every language whose grammar includes its module. A new
architecture is a new module ([adding-an-architecture.md](adding-an-architecture.md)).

A construct parses in a language when at least one of the language's assemblers accepts it.

## Manifest

`languages.config.cjs` holds the registry metadata, the editor settings of each syntax, the block
kinds both syntaxes share and the five language entries. `scripts/lib/manifest.ts` validates it on
load and names the field of any error. `scripts/build.ts` generates these files from it:

- `extension.toml`
- `languages/<dir>/config.toml` and the composed query files next to it
- `tree-sitter/tree-sitter.json`
- `tree-sitter/<grammar>/grammar.js` and `tree-sitter/<grammar>/src/scanner.c`

`scripts/tree-sitter.ts generate` then runs `tree-sitter generate` with its built-in JavaScript
engine and writes each grammar's `src/parser.c`. The generated files are committed, because Zed
reads them from the repository. `bun run check:generated` regenerates everything into `.build/` and
fails on any difference.

## Modules

`tree-sitter/common/define-grammar.js` composes a grammar from the modules the manifest names, in
the order `core`, the syntax family (`gas` or `nasm`), then each architecture (`arm`, `x86`). A
module is a function of the language's syntax, architectures and dialect. It returns three fields:

| Field     | Holds                                                                                    |
| --------- | ---------------------------------------------------------------------------------------- |
| `rules`   | the rules the module owns. A name defined by two modules is an error                     |
| `choices` | alternatives for the shared choice points, merged across modules with duplicates dropped |
| `extras`  | tokens allowed anywhere, such as block comments                                          |

The shared choice points are `_item`, `_line_content`, `_statement`, `instruction`, `_mnemonic`,
`_local_label`, `_instruction_operand`, `_operand`, `_value`, `_expression`, `_symbol`,
`_defined_name`, `immediate` and `symbol_type`.

No grammar declares a word token. The scanner reads every listed word ([arm.md](arm.md#keywords)).

`_operand` is a directive argument. `_instruction_operand` is an instruction operand, which is any
`_operand` or an ARM form. ARM registers, memory operands and register lists are not directive
arguments, and `.quad x0` names a symbol.

The modules decide what each dialect contains. Symbol types written with `@` (`.type f, @function`)
come from the x86 module, and the ARM grammars read `@note` as a comment. A module may also depend
on the dialect. The ARM module adds dollar labels only for Assembly and ARM, and Apple's positional
macro arguments only for ARM (Apple). The scanner reads such a token wherever the grammar allows it,
so the grammar alone decides the dialect.

## Query and test sources

Query fragments are in `queries/<source>/`, and corpus tests in `test/corpus/<source>/`. Each
language takes its sources in order from general to specific. They are `core`, the syntax family,
each architecture, then `<arch>.<syntax>` for rules of one pairing (AT&T operands and `@` symbol
types are in `x86.gas`). Corpus tests also take the directory named after the grammar, for the
behavior of one dialect.

The build joins the fragments of each query kind into one file, from general to specific. Zed reads
one file per query kind and paints a character with the last capture that covers it, so a later
pattern overrides an earlier one.

## Line joins

A backslash followed by a newline joins two lines in every syntax. nasm and yasm join them, and in
GNU syntax the C preprocessor does. In GNU syntax blanks may stand between the backslash and the
newline, as the preprocessor allows. `lexical.js` holds this rule (`spacedJoins`), and a test checks
it against the scanner's `ASM_SPACED_JOINS`.

In a `.S` file every line that ends in a backslash continues on the next, and a join inside a word
splices it. GNU as and clang reject a backslash-newline in the code of a `.s` file, so the
GNU-syntax languages join code lines as the preprocessor does without misreading a valid `.s` file.

A join is a blank between tokens and a splice inside a name, a number or an operator. A string
continues past it. `.long A | \` followed by `B` on the next line is one directive. A backslash that
no newline follows keeps its GNU meaning, a macro argument (`\reg`) or `\()`.

`define-grammar.js` passes every rule through `tree-sitter/common/joins.js`, which lets a join stand
between any two characters of a terminal. A join may precede every character of a token but the
first, so no token starts or ends with a join. A string of several characters becomes a pattern
aliased to its own text, and `<<` keeps its node name. A join between tokens is an extra. Numbers
are scanner tokens, and the scanner steps over a join inside a number the same way
([scanner.md](scanner.md#numbers)).

The scanner steps over joins between tokens, in strings and in raw text. In NASM its word readers
and line comments also step over them (`ASM_WORD_JOINS`, `ASM_COMMENT_JOINS`). At a backslash that
is no join between two tokens, the scanner hands the rest of the scan a lexer that offers the
backslash again, and every token is decided as without joins.

Limits:

- In GNU syntax a word the scanner reads (a mnemonic, a directive, a register, a prefix or a
  statement's label) ends at a backslash. The scanner gets one token end and cannot read past the
  backslash and return, so `push\width` (a word and a macro argument) and `.lo\` followed by `ng`
  (one word) cannot be told apart.
- In GNU syntax a line comment ends at its line end. In a `.S` file the preprocessor continues a
  `// note` that ends in a backslash on the next line, and GNU as does not for a `.s` file. Both
  open as the same language.
- A comment opener split by a join (`/`, backslash, newline, `*`) is not joined.

## Statements

A statement ends at a newline, a statement separator or the end of the file. GNU as reads a missing
final newline as one (`end of file not at end of a line; newline inserted`). The scanner reads the
end of the file as a zero-width terminator, and as the closer of each block still open there.

The top level and every body are one list of statements and label blocks.

## Comments

A comment that fills its line is a `comment_line`. Consecutive comment lines form one
`comment_block`, which ends at the end of its last comment. A blank line, a statement or a `/* */`
comment ends the block. A comment after code or after a label on its line is a `line_comment`, an
extra that may stand wherever a blank may. So is a `;` comment in Assembly that ends before a `;`
and a directive.

The scanner returns a comment as a comment line where a statement can start and only blanks precede
it on its line. The newline after a comment line is the extra `_comment_newline`, which the scanner
returns from a state bit ([scanner.md](scanner.md#state)). tree-sitter leaves the extras at the end
of a node outside it, so a block ends at its last comment and the newline after it stays in the
list around the block. During error recovery every comment is a `line_comment` and every newline
ends a statement.

`gc` in vim mode selects a block as one node ([editor.md](editor.md#text-objects)).

On x86 in GNU syntax, `/` at the start of a line starts a comment, as `#` does
([sources/gas.md](sources/gas.md#input-scrubbing)). Elsewhere `/` is division.

A `/*` without its `*/` is a `block_comment` to the end of the file in the languages GNU as reads,
as GNU as reads it. In ARM (Apple) it is an error, as in clang.

## Line markers

A line marker is a `line_marker` with the fields `line`, `file`, `flag`, `increment` and
`argument`:

| Form                                  | Languages  | Source                                                                                                                                  |
| ------------------------------------- | ---------- | --------------------------------------------------------------------------------------------------------------------------------------- |
| `# 12 "file.c" 1 3`                   | GNU-syntax | `#` in the first column, then a number ([gas.md](sources/gas.md#input-scrubbing), [clang.md](sources/clang.md#comments-and-separators)) |
| `%line 12+1 file.asm`, `# 12 "f.c" 1` | x86 (NASM) | a number, an increment touching it, a file ([nasm.md](sources/nasm.md#line-markers))                                                    |
| `# text`                              | x86 (NASM) | `#` in the first column and a blank ([yasm.md](sources/yasm.md#lines))                                                                  |

After the number, or after the file and flags, the rest of a GNU-syntax line marker is an
`ignored_text`, because GNU as ignores it (`s_linefile`, `ignore_rest_of_line`) and clang reads a
`#` line without a file string as a comment (`# 1 bit (last block flag)`).

A `#` in the first column followed by anything else is a C preprocessor line or a comment in GNU
syntax, and an error in NASM syntax (`#define X 1`). `%line` without a number is an open construct
([Open constructs](#open-constructs)).

## Labels

Local labels are the node `local_identifier`. They are the names each assembler keeps out of the
symbol table:

| Dialect             | Local names                                                                |
| ------------------- | -------------------------------------------------------------------------- |
| ELF (GNU as, clang) | `.L` names                                                                 |
| ARM (Apple)         | `L` names (`Ltemp` never reaches the Mach-O object file, and `.Ldot` does) |
| NASM                | names that start with `.` or `$.`                                          |

Other names, such as `.text`, are identifiers. In ARM (Apple) an `L` name is also local in operands,
except the seven words that are also a register, a condition or a shift
([arm.md](arm.md#apple-l-names)).

A global label starts a `label_block`. The block holds everything up to the next global label or the
end of the file, the span `.size f, .-f` measures. Local labels, comments and preprocessor lines
inside the span belong to the block. So do the comment and definition lines after its last
instruction, up to the next global label:

```asm
main:
    ret
    // end of main
    .equ SIZE, 4
helper:
```

The comment and the `.equ` line are in the block of `main`. Lines before the first global label stay
at the top level.

A label block takes every statement after it (right precedence). No statement follows a label block
in the tree, and tree-sitter reuses a whole block after an edit ([performance.md](performance.md)).

A label after a statement on the same line (`nop main:`) is an error in GNU syntax, as for the
assemblers. nasm and yasm reject it too. The NASM grammar reads it as a segment with its operand
missing, the reading `es:` needs while it is typed.

GNU syntax takes several labels on one line (`a: b: nop`), because GNU as and clang read the rest
of the line after a label as a new statement. NASM syntax takes one, the first token of the line
([nasm.md](sources/nasm.md#statements)), so `outer: inner: nop` is an error. The data of an `at`
line is a line of its own, so it may start with a label (`at s.x, l: dd 1`). The scanner reads no
label where the zero-width marker `_after_label` is valid, which the NASM label rule offers only
directly after a label.

Numeric labels are `numeric_label`, defined (`0:`, `1:`, `10:`) or referenced (`1b` backward, `1f`
forward). Only lower-case `b` and `f` count, so `0b101` and `0x1f` stay integers. `1B` and `1b:` are
errors. A blank may stand before a label's colon (`lbl :`, `.Lx :`, `1 :`). Dollar labels (`1$:`,
`1$`) parse in Assembly and ARM only. GNU as for AArch32 accepts them and forgets them at the next
non-local label.

A label whose name is a macro argument or a concatenation (`\name:`, `\n\()_end:`) starts no block,
because the name exists only after expansion.

## Blocks

Macros, conditionals and repeat blocks are blocks, and in NASM structures too
([nasm.md](nasm.md#structures)). Each has a header, a `body` of statements and label blocks, and a
closer:

| Node               | Header                                                                           | Clauses                                                     | Closer                 |
| ------------------ | -------------------------------------------------------------------------------- | ----------------------------------------------------------- | ---------------------- |
| `macro_definition` | `.macro`, the name and the parameters                                            | none                                                        | `.endm` or `.endmacro` |
| `conditional`      | an `.if` opener and its condition, or `left` and `right` for `.ifc` and `.ifeqs` | `elseif_clause`s, then an `else_clause`, each with its body | `.endif`               |
| `repeat_block`     | `.rept` and a count, or `.irp` and `.irpc` with a parameter and its values       | none                                                        | `.endr`                |

The `.if` openers are `.if`, `.ifdef`, `.ifndef`, `.ifnotdef`, `.ifb`, `.ifnb`, `.ifc`, `.ifnc`,
`.ifeqs`, `.ifnes`, `.ifeq`, `.ifne`, `.ifge`, `.ifgt`, `.ifle` and `.iflt`, which every GNU
assembler accepts. Each reads its condition in the form of its handler: an expression (`.if`,
`.ifeq` and the others), a name (`.ifdef`), text (`.ifb`), text to the comma and text to the
statement end (`.ifc`), or two strings (`.ifeqs`). Every branch of a conditional parses, `.if 0`
included. `.irp` and `.irpc` values
are separated by commas or blanks (only commas in ARM (Apple)).

A body starts at the end of its header line, with the newline or `;` that ends the header, and runs
to the next clause or the closer. Zed indents from ranges that start on the line above, and every
block and clause indents alike ([editor.md](editor.md)).

The scanner reads block words as whole words in any case, as GNU as accepts them. `.macros` and
`.ifx` are ordinary directives ([arm.md](arm.md#keywords)). The header is a rule of its own. A name
the header requires closes like a missing operand when the line ends early, so a header being typed
never takes in the next line. A closer ends its block whatever follows it, and the rest of its line
must be empty. `.endif nop` closes and then reports `nop`, as GNU as does.

### Nesting

The assemblers read the body of a macro or repeat block as text up to its closer. `.endm` ends a
macro and `.endr` a repeat block, even while a block opened inside is still open. The scanner does
the same. At `.endm` it ends every conditional and repeat block still open inside, and at `.endr`
every conditional, each with the hidden closing token. Then it reads the closer. `.endif` never ends
a macro or a repeat block.

The scanner reads `.else` and `.elseif` like closers, to know where one fits. A second `.else` in a
conditional, or `.elseif` after `.else`, is a token no rule accepts and parses as an error. Both
assemblers reject them. A closer outside any block, `.else` outside a conditional and `.end` inside
a block read alone, and `.elseif` outside a conditional reads its expression, because a macro can
supply the other half and a header being typed leaves its closer outside.

As a limit, the scanner does not see whether a macro or repeat block encloses a line. A stray
`.endm` or `.endr` inside a conditional also ends that conditional, where GNU as ignores it.

### End of file

A block open at the end of the file ends there, with a hidden zero-width token from the scanner. The
tree shows a closer only where the text has one. The body of such a block is an `unclosed_body`, and
`body` is a body that a closer or clause follows. The assemblers also end every open block at the
end of the file, and report it. The grammar does not report it.

When the last line is broken and no newline follows it, the scanner still closes the innermost block
at the end of the file. Error recovery then keeps every block, and only the broken line is an error
node. A `.` typed for `.endm` on the last line of a new file leaves the macro, the color of its name
and its outline entry in place.

The tokens that close the input carry a one-byte scanner state that no other token has. In error
recovery tree-sitter ignores a zero-width token unless the scanner state changed, and the state
makes the first of them count. When the token before already closed the input, the scanner writes
nothing during recovery.

## Open constructs

While a line is typed its last construct is often open. The scanner closes it with a zero-width
token, so error recovery never pulls in the next line. These close at the line end, before a
separator, or before any character that cannot continue them:

- an operand missing after a comma
- an expression missing after an operator, `(`, `#` or `$`
- a parenthesis, bracket, register list or GNU-syntax string left open
- a relocation without its specifier, and a register without its name after `%`
- in ARM, a register range without its end, a `:lo12:` relocation without its name or second colon,
  and a `sym(GOT)` suffix without its name or `)`

Each missing piece and each open construct has its own closing token ([scanner.md](scanner.md)).
`mov x0, , x1` keeps both operands, and `ldr x0, [x1` closes its bracket at the line end. Character
constants and strings end at the closing quote or the line end, unless the line ends in a join,
which continues them. GNU as and clang read a string on to its closing quote across lines, with a
warning, and GNU as takes the newline after a lone `'` as the character. The grammar ends both at
the line end, as Zed's C grammar does, so an open quote never changes the lines below.

A string escape is GNU as's set in every GNU-syntax language: `\` and 1 to 3 octal digits, `\x` and
any number of hex digits, or `\` and any other character
([sources/gas.md](sources/gas.md#strings)). clang rejects the other escapes, but inside a macro body
`\` in a string may start a macro argument, which both assemblers replace first.
In NASM a backquote string takes nasm's escapes
([sources/nasm.md](sources/nasm.md#assembler-tokens)). The scanner reads every escape as an
`escape_sequence`, so the digit counts of the escapes cost no lexer states.

Eight checks cover this:

1. `test/grammar/typing.test.ts` types every prefix of every fixture line, with and without the
   final newline, and of every corpus example. Every other line must parse as before, except these:
   - the lines a typed line continues into through a join (any line but a GNU-syntax line comment)
   - the lines an unclosed `/*` reaches, up to its `*/` or the end of the file
   - the next line, when a C macro call line ends with `,`, a separator or an operator
   - for a typed line that holds a block's opener, clause or closer, also on a line it joins before
     or after the typing, the other such lines of that block and of the blocks around it

   A mode line (`.intel_syntax`, `.att_syntax`, `.altmacro`, `.noaltmacro`) is not checked, because
   its mode changes the lines after it.
2. The same file types every printable character after each kind of open construct, in every
   grammar. It types them before a next line and as the last line of a file without a final newline,
   inside a `.if` and a `.rept` (a label block in NASM) that the end of the file closes. The lines
   before must parse unchanged.
3. `test/grammar/closing.test.ts` checks the scanner against each generated `parser.c`. It parses a
   line that stops at an open construct, once for every grammar site that uses a closing token, and
   reads from tree-sitter's debug log the parse states before any error recovery. For every
   printable character followed by `a` or `=`, the scanner must close exactly when no token those
   states accept can start the text, and with the token that site uses.
4. `test/grammar/typing.test.ts` also types every pair of printable characters after an item of
   each argument list, glued and after a blank. The lists are a macro call, a quoted argument, a
   parenthesized group, a C macro call, an `.irp` value, a default, an ARM shift and an x86
   register, and in NASM a macro call, a group, a symbol declaration, a directive and an `%if`
   condition. Each parse must finish within 5 seconds.
5. In NASM the scanner writes a zero-width blank before any `{` where a list may go on. If nothing
   in the list could read the `{`, a missing item would fill the slot, and the parser would add
   blanks and missing items without end. `test/grammar/typing.test.ts` reads the generated
   `grammar.json` and requires every list that a blank separates to take a brace group after it, or
   to end in the rest of the line, as an `%if` condition does.
6. `test/grammar/typing.test.ts` types unfinished parameter lists, conditionals, typed operands, C
   macro calls and an ARM alignment, and requires each line after them to parse. A construct that
   cannot close at a line end lets error recovery go back into it, and the words of the lines below
   then fit it.
7. `test/grammar/closing.test.ts` reads each `parser.c` and requires every parse state that reads
   `)`, `]` or `}` to also read an `_unclosed` token or a line end.
8. `check:c` builds `test/c/lines.c` with the tree-sitter runtime of the CLI's own crate. It takes
   every prefix of every distinct corpus example line, alone and with each printable character after
   it, and parses it followed by four `mov a, 1` lines. Each of those lines must parse as an
   instruction that spans it, with no error in or above it, unless the line opens a block comment
   that runs to the end of the input, as GNU as and the preprocessor read an unclosed `/*`. The
   first may be taken only after a join, by a C macro call whose code ends with `,`, a separator or
   an operator (comments are read from the tree's extras), or after an error that tree-sitter
   detected at a token before the line end. In that case its recovery may skip the line end and keep
   the line's construct open for the first token of the next line, because skipping costs it less
   than dropping the nodes the line built. A parse that calls the progress callback more than once
   per byte, that is takes more than 100 parser steps per byte, fails as running away. The most any
   input takes is about one call per 20 bytes.

## Assemblers

The tables in the following sections were measured with GNU as 2.46.1 (x86-64, AArch64) and 2.45
(AArch32) and clang 22.1 (x86-64, AArch64, AArch32, Apple arm64). These forms are accepted by all of
them:

- `.macro` with the parameters `a, b`, `a=1`, `a = 1`, `a:req` and `rest:vararg`, keyword calls such
  as `m b=2, a=1`, `.exitm` and `.purgem`
- in a macro body, `\name`, the counter `\@`, the separator `\()` and `\+`, each glued to other text
  (`no\s`, `\name\()_end`), as the mnemonic (`\op`) or as a label (`\name:`)
- the `.if` openers above, `.elseif`, `.else` and `.endif`
- `.rept N`, `.irp r, 1, 2` and `.irpc c, 123`, each closed by `.endr`
- numeric labels and a blank before a label's colon
- `.equ`, `.set` and `.equiv` with `NAME, expr` (the comma is required), `NAME = expr` and
  `. = expr`
- decimal floats in `.float`, `.single` and `.double` (`1.5`, `.5`, `1.`, `1e3`, `1E3`, `1.5e+3`,
  `-1.5`, `1` and `inf`)
- blank-separated arguments in `.loc 1 2 3 prologue_end is_stmt 0`, where commas are an error
- adjacent strings in `.ascii` (`.ascii "a" "b"` stores `ab`)
- empty arguments (`.p2align 4,,10`, `.balign 8,,4`)
- `.byte 1 -2` as one value, -1
- `.2byte`, `.4byte` and `.8byte`, which compilers write in debug information

`1.5f`, `.byte 1 2`, `.1byte`, `.3byte` and `.16byte` are errors to all of them.

The assemblers differ in these forms:

|                                                   | GNU as x86-64 | GNU as AArch64 | GNU as AArch32                                  | clang ELF                                                          | clang Apple arm64    |
| ------------------------------------------------- | ------------- | -------------- | ----------------------------------------------- | ------------------------------------------------------------------ | -------------------- |
| Directive names in upper case                     | accepted      | accepted       | accepted                                        | accepted, except `.text`, `.data`, `.section`, `.endm` and `.endr` | same as clang ELF    |
| `.endmacro`                                       | error         | error          | error                                           | closes a macro                                                     | closes a macro       |
| Blanks between macro parameters (`.macro m a b`)  | accepted      | accepted       | accepted                                        | accepted                                                           | error                |
| Blanks between `.irp` and `.irpc` values          | accepted      | accepted       | accepted                                        | error                                                              | error                |
| One-line blocks (`.rept 2; nop; .endr`)           | accepted      | accepted       | accepted                                        | accepted                                                           | `;` starts a comment |
| `$0` to `$9` and `$n` in a macro body             | error         | error          | error                                           | error                                                              | positional arguments |
| Dollar label `1$:`                                | error         | error          | accepted, forgotten at the next non-local label | error                                                              | error                |
| `.eqv NAME, expr`, `NAME == expr`                 | accepted      | accepted       | accepted                                        | error                                                              | error                |
| Prefixed floats `0f1.5`, `0d1.5`, `0f+1.5`, `0f1` | accepted      | accepted       | accepted                                        | error                                                              | error                |
| Hexadecimal float `0x1.8p0`                       | error         | error          | error                                           | accepted                                                           | accepted             |
| Integer suffixes `1u`, `1UL`, `1ll`, `0x10ull`    | ignored       | ignored        | ignored                                         | ignored                                                            | ignored              |
| Integer suffixes `1LU`, `1llu`                    | ignored       | ignored        | ignored                                         | error                                                              | error                |
| Macro call `m 1 2`                                | two arguments | two arguments  | two arguments                                   | two arguments                                                      | one argument `12`    |
| Macro call `m 1 -2`                               | two arguments | one argument   | one argument                                    | one argument                                                       | one argument         |
| Adjacent strings in `.asciz` and `.string`        | accepted      | accepted       | accepted                                        | error                                                              | error                |

GNU as takes any of `f`, `d`, `e`, `r`, `s`, `x`, `h`, `p` and `b`, in either case, as the letter of
a prefixed float. Inside a float directive it reads `0x10` as 10.0, the prefix followed by a decimal
number. clang reads `.MACRO` but ends a macro body only at a lower-case `.endm` or `.endmacro`, and
a repeat body only at a lower-case `.endr`.

## Macros

A macro definition takes the parameters `a`, `a=default`, `a:req` and `a:vararg`, and closes with
`.endm` or `.endmacro`. A comma may follow the name (`.macro loadsp, rb`), as in both assemblers.
Parameters are separated as call arguments are ([Call arguments](#call-arguments)). In ARM (Apple)
a comma between parameters is optional, and a default runs to the next comma, as clang's
`parseDirectiveMacro` and `parseMacroArgument` read it on Darwin
([clang.md](sources/clang.md#macro-headers)).

`\name`, `\@` and `\+` are `macro_argument` nodes. Text glued to an argument forms a `concatenation`
(`no\s`, `\name\()_start`, `.Lx\@`). A concatenation may be a mnemonic, an operand, a label, or the
name of a macro (`.macro w_avg_\bd\()_2 tap`), an assignment (`\sym\()_x = 2`) or a register alias
(`\name .req \tgt`). An ARM register glued to an argument heads the concatenation as a `register`
(`v4\sz`). GNU as reads these glued forms:

| Form      | Reading                           | Example     |
| --------- | --------------------------------- | ----------- |
| `\()`     | a separator between glued pieces  | `\a\()_x`   |
| `\(text)` | the literal text, an `identifier` | `nop\(lit)` |

GNU as cleans each line before it reads macros, and the cleaning turns `'x` into a number
([gas.md](sources/gas.md#input-scrubbing)). So `\a'x` is the argument `\a` and the character
constant `'x`.

The scanner reads glued pieces only where nothing separates them from the piece before, and never
during error recovery, so recovery cannot glue the next line onto a name.

A macro call takes keyword arguments (`m b=2, a=1`). A keyword is a word followed by `=` (not `==`),
blanks allowed, because GNU as drops a blank before and after `=` (`psr = r5`). A keyword with no
value (`m b=`) ends at a comma or the line end. The first argument may be empty
(`diff_pixels , aligned=1`).

ARM (Apple) adds Apple's positional arguments `$0` to `$9` and `$n`. Apple's clang substitutes a
positional argument whatever follows it, so `$0.16b` and `$0abc` are the argument glued to text.
These words are macro arguments in ARM (Apple) before any other reading.

### Call arguments

A macro call has the form of an instruction, and its arguments may be separated by blanks. The
generated instruction and directive tables tell a call from an instruction
([scanner.md](scanner.md#generated-tables)), and only a call takes blank-separated arguments.

Instruction operands are separated by commas, as every assembler requires. `movl %eax %ebx`,
`add x0, x1 x2`, and NASM's `mov eax 1` and `push 1 2` are errors. In NASM a name or a macro token
before an operand may be a macro that expands first
([nasm.md](nasm.md#macro-calls-and-macro-words)). Directive arguments and `.if` conditions are
separated by commas. As a limit, a macro named like an instruction (`.macro mov a b`, then
`mov 1 2`) reads as the instruction.

An argument is a run of tokens, split by the rule of the language's assembler. One token stands
alone, and two or more form an `argument` node. Tokens keep their kind: names, numbers, strings,
character constants, registers (`%rax`, `x0`), macro arguments, operators and punctuation. A
bracket that closes no group (`b)`, `}`) is a hidden mark, so every visible closing bracket closes
a construct ([Open constructs](#open-constructs), rule 7).

GNU as splits a call, a parameter list and an `.irp` or `.irpc` value list in Assembly, ARM and
x86 (GAS) ([gas.md](sources/gas.md#macro-call-arguments)):

- A comma ends an argument, also inside `( )` and `[ ]` (`m (a, b)` holds `(a` and `b)`).
- A blank ends an argument only where GNU as keeps it. It keeps a blank after a token that ends in
  a symbol character, a string or a character constant whose value is 0 to 9, and before a symbol
  character, `"`, `'` or `\`. It drops every other blank, and the text on both sides is one
  argument. Blanks inside `( )` and `[ ]` never split.
- An argument that starts with a quote ends at its closing quote, and the next argument may follow
  glued (`m "a"b` holds two). In alternate macro mode `%expr` and `<text>` end the same way.
- A keyword value and a default are read like an argument.

The symbol characters are generated per target from GNU as's `tc_symbol_chars`
([scanner.md](scanner.md#generated-tables)). ARM takes the AArch32 ones (`[]{}`), x86 (GAS) the x86
ones (`*%-([`) and Assembly both.

| Line      | ARM                 | x86 (GAS)           |
| --------- | ------------------- | ------------------- |
| `m 1 -2`  | one argument `1-2`  | `1` and `-2`        |
| `m F (1)` | one argument `F(1)` | `F` and `(1)`       |
| `m a ~b`  | one argument        | one argument        |
| `m a "b"` | `a` and `"b"`       | `a` and `"b"`       |
| `m x0 #1` | one argument `x0#1` | `x0` and a comment  |
| `m a [b]` | `a` and `[b]`       | `a` and `[b]`       |
| `m a {b}` | `a` and `{b}`       | one argument `a{b}` |

The grammar tracks for each token whether it ends in a symbol character, and the scanner writes the
zero-width `_blank` only where GNU as keeps a blank ([scanner.md](scanner.md)). Assembly reads `#`
as x86's comment, also at the start of an argument.

ARM (Apple) follows Apple's clang ([clang.md](sources/clang.md#macro-call-arguments)). Only a comma
ends an argument, parentheses group their commas, blanks never split (`m "a" -1` is one argument),
and a `=` inside an argument is an error.

### Alternate macro mode

`.altmacro` turns GNU as's alternate macro mode on and `.noaltmacro` turns it off. The words are
generated from GNU as's `s_altmacro` entries and clang's `DK_ALTMACRO` and `DK_NOALTMACRO`. The
scanner keeps the mode, in text order, in one bit of its state. Every GNU-syntax language reads it.
In the mode a macro call argument, a keyword argument's value and an `.irp` or `.irpc` value may
also be one of these items, as GNU as reads them:

| Item     | Node                                                    | Example                    |
| -------- | ------------------------------------------------------- | -------------------------- |
| `%expr`  | `unary_expression` with the operator `%`                | `put_pic %(.Lpic_idx - 1)` |
| `<text>` | `string`, nested pairs inside, `!` escaping a character | `m <q r>, <a!>b>`          |
| `'text'` | `string`, `''` for a quote                              | `m 'it''s'`                |

A `<` ends the argument before it, glued or after a blank (`m a<b c>` is `a` and `<b c>`). An
unclosed `<text` or `'text` ends at the line end. Outside the mode `<` is an operator (`m a<b`), and
`%` is an operator, or the register prefix in x86 (GAS) and Assembly (`m %function`).

## Directives

`NAME = expr`, `NAME == expr` and `. = expr` are an `assignment`. `.equ`, `.set`, `.equiv` and
`.eqv` stay directives whose first argument is the name.

Each GNU-syntax directive takes the form of the handlers that read it in GNU as and clang
([sources/gas.md](sources/gas.md#directive-arguments),
[sources/clang.md](sources/clang.md#directive-arguments)). The scanner returns the token of the
word's form, and the grammar has one rule per form. Each is a `directive` with a `name` and
`argument` fields:

| Form                   | Arguments                                                                    | Example                                   |
| ---------------------- | ---------------------------------------------------------------------------- | ----------------------------------------- |
| none                   | nothing                                                                      | `.fnstart`                                |
| rest                   | nothing, and the rest of the line is the next statement, a sibling node      | `.code64 nop`, `.previous x: ret`         |
| end                    | nothing; at the top level the rest of the file is one `ignored_text` node    | `.end`                                    |
| expressions            | expressions separated by commas                                              | `.byte 1, 2`                              |
| optional expressions   | the same, and any item may be empty                                          | `.p2align 4,,15`                          |
| floats                 | floats separated by commas                                                   | `.double 1.5`                             |
| name                   | one name                                                                     | `.cfi_label L`                            |
| names                  | names separated by commas, and a comma may end the list                      | `.globl a, b,`                            |
| optional name          | one name or none                                                             | `.thumb_func`                             |
| name and expressions   | a name, a comma, then expressions                                            | `.set x, 1`                               |
| common                 | a name, a comma or a blank, then expressions                                 | `.comm buf 64, 8`                         |
| strings                | strings, adjacent or separated by commas                                     | `.ascii "a" "b"`                          |
| string                 | one string                                                                   | `.include "f.s"`                          |
| optional string        | one string or none                                                           | `.error`                                  |
| string and expressions | a string, then strings or expressions                                        | `.incbin "f", 0, 4`                       |
| text                   | one `text` node holding the pieces of the rest of the statement              | `.arch armv8-a+crc`                       |
| word                   | one word or symbol type, or none                                             | `.syntax unified`, `.seh_pushframe @code` |
| words                  | values separated by blanks                                                   | `.loc 1 2 3 is_stmt 0`                    |
| registers              | registers, register lists and values                                         | `.cfi_offset x29, -16`, `.save {r4, lr}`  |
| section                | a name to a blank or comma, or a string, then values                         | `.section .note.GNU-stack,"",%progbits`   |
| type                   | a name, an optional comma and a type, or an expression                       | `.type f, %function`, `.type 32`          |
| symver                 | a name, a comma, a versioned name, an optional `local`, `hidden` or `remove` | `.symver f, f@@V_1`                       |
| cfi escape             | expressions, or `data2 (x)` and its kind with a blank                        | `.cfi_escape 0x0f, data2 (1)`             |
| seh handler            | a name or expression, then symbol types or expressions                       | `.seh_handler h, @except`                 |
| attribute              | a tag, a comma, a value                                                      | `.eabi_attribute Tag_CPU_name, "cortex"`  |
| attribute subsection   | values separated by commas                                                   | `.aeabi_subsection aeabi_pauthabi, 1, 0`  |
| reloc                  | an offset, a relocation name, an optional expression                         | `.reloc ., R_X86_64_NONE, x`              |
| func                   | a name and an optional label                                                 | `.func f, g`                              |
| title                  | a string, or text that starts with no string                                 | `.title "x"`                              |
| version                | expressions, then an optional `sdk_version` and expressions                  | `.build_version macos, 14, 0`             |
| float space            | a count, then an optional float                                              | `.dcb.d 2, 1.5`                           |
| insn                   | an encoding, an opcode, a `/digit` or `+r` marker, then operands (x86)       | `.insn VEX.L0.0F.W0 0x58, %xmm1, %xmm2`   |

A text node keeps the kinds of its pieces, so `armv8`, `a` and `crc` are identifiers. A versioned
name keeps its `@` in AArch32 ELF, where GNU as stops reading `@` as a comment after `.symver`.

A language's directive takes the smallest form that accepts what each of its assemblers and builds
accept, and `words.h` joins the roles of a word that several tables of a language list. ARM `.ltorg`
is the rest form of AArch64, though AArch32 reads nothing after it. Where two builds read one line
two ways, the tree shows one: `.type g %object`, without a comma, is ELF's type in GNU as and COFF's
expression `g % object`, and the tree reads the expression. GCC writes the comma.

A required first argument closes like a missing operand when the line ends early
([Open constructs](#open-constructs)), so a directive being typed keeps its error on its own line.

## Names

A GNU-syntax name starts with a letter, `_`, `.` or `$` and goes on with these, digits and `?`,
which clang takes in a name ([sources/clang.md](sources/clang.md#tokens)). In x86 (GAS) and Assembly
`?` may also start a name, as in GNU as's Interix builds. Names are ASCII in every language, though
GNU as and nasm take bytes from 128 up.

In x86 (GAS) `@` also starts and goes on a name, as in GNU as's PE builds and clang. After a name, a
glued `@` and a word is a `relocation` when the word is a specifier of GNU as's `lex_got` or clang's
`atSpecifiers`, in any case, and part of the name otherwise. The scanner reads the table
`ASM_X86_GAS_AT_SPECIFIERS` ([scanner.md](scanner.md#numbers)).

| Input              | Reading                     |
| ------------------ | --------------------------- |
| `call foo@PLT`     | a relocation                |
| `.long foo@gotoff` | a relocation                |
| `call _f@8`        | the name `_f@8`             |
| `_f@8:`            | a label named `_f@8`        |
| `@feat.00 = 1`     | an assignment to `@feat.00` |

Assembly keeps reading a glued `@` word as a relocation and any other `@` as a comment, because `@`
also starts an AArch32 comment there.

## Numbers

The forms of each language are the union of its assemblers' forms
([sources/gas.md](sources/gas.md#numbers), [sources/clang.md](sources/clang.md#tokens)). ARM (Apple)
takes clang's forms only.

| Form                  | GNU as and clang languages                                                                                                         | ARM (Apple)                    |
| --------------------- | ---------------------------------------------------------------------------------------------------------------------------------- | ------------------------------ |
| integer               | decimal, octal (`08` is an error), `0x` with or without digits, `0x` in four `_` groups, `0b`                                      | decimal, octal, `0x`, `0b`     |
| integer suffix        | `U`, then `L` or `LL`, then `U` if none came before, in any case                                                                   | `U`, then up to two `L`        |
| float                 | clang's decimal floats with optional exponent digits (`1.5`, `1e`), hex floats (`0x1.8p0`), GNU's `0` and a float letter (`0f1.5`) | clang's decimal and hex floats |
| float letters         | `dDFreEgGf` and, from `FLT_CHARS`, `hHB` for x86 and `RsSpPhH` for AArch64 and AArch32. Assembly takes both                        | none                           |
| local label reference | an integer, then `b` or `f` (`1b`, `01b`, `0b1b`, `1ub`)                                                                           | the same                       |

GNU as's float body may be empty or a lone sign (`0d`, `0e+`) and may be `nan`, `snan`, `qnan`,
`inf` or `infinity`. `0f` alone or with a sign alone is a local label reference. A float in an
expression needs no `0` and letter in clang, so `1.5` is a float there.

A float-directive value (`.float`, `.double`, `.dcb.d`) is no expression. It is an optional sign
and an integer, a float, `inf` or `nan` (clang and GNU as), or GNU as's `0` and any letter before a
float body (`0x1.5` is 1.5) or `:` and hex digits for the exact bits. Where GNU as reads the
language, a value may be empty or a lone sign (`.double 1,,2`). A symbol, a macro argument or a C
macro call may stand for a value, as for a string.

## Expressions

GNU as and clang group operators by GNU's precedence, not C's, on every ELF target, x86 and ARM.
clang uses a third order on Apple targets, and nasm and yasm use C's. These are the levels from the
highest to the lowest, measured with fifteen `.if` probes per assembler (`2 + 3 << 1` is 8 in GNU's
order, 10 in Apple's and nasm's):

| Level | GNU syntax on ELF | Apple (clang) | NASM and yasm |
| ----- | ----------------- | ------------- | ------------- |
| 1     | `* / % << >>`     | `* / %`       | `* /`         |
| 2     | `\| & ^ !`        | `+ -`         | `+ -`         |
| 3     | `+ -`             | `<< >>`       | `<< >>`       |
| 4     | comparisons       | comparisons   | `&`           |
| 5     | `&&`              | `\| & ^`      | `^`           |
| 6     | `\|\|`            | `&& \|\|`     | `\|`          |
| 7     |                   |               | comparisons   |
| 8     |                   |               | `&&`          |
| 9     |                   |               | `\|\|`        |

Assembly, ARM and x86 (GAS) use the first column, ARM (Apple) the second and x86 (NASM) the third.
Operators of one level group from the left. Precedence shapes the tree only, never a color.

Assembly, ARM and x86 (GAS) read the binary `!` (or-not, `1 ! 2` is `1 | ~2`), which GNU as reads on
every target. clang takes it for x86 and AArch64 ELF and rejects it for AArch32 and Apple. `%` is
the remainder in every GNU-syntax language. In x86 code a `%` that starts a register name is a
register ([x86.md](x86.md)).

In Intel syntax GNU as keeps its own order. It reads `shl`, `shr` and `mod` at level 1, `and`, `or`
and `xor` at level 2, and `eq`, `ne`, `lt`, `le`, `gt` and `ge` with the comparisons. clang's Intel
mode uses C's order (`2 + 3 shl 1` is 8 in GNU as and 10 in clang). The grammar follows GNU as.

### Dollar names

In GNU syntax `$` starts a name (`$x:`, `.word $4`, `foo+$bar`). GNU as and clang read it as a name
character. Before an operand where an immediate fits and a register may stand, `$` is the immediate
prefix instead. That holds in instruction operands, macro arguments and the ARM directives with
register operands ([arm.md](arm.md#directives-with-register-operands)).

| Input                        | x86 (GAS)    | ARM and Assembly                | ARM (Apple)                     |
| ---------------------------- | ------------ | ------------------------------- | ------------------------------- |
| `mov $4, %eax`, `add r0, $4` | an immediate | an immediate, as `#4`           | the macro argument `$4`         |
| `add x0, x1, $foo`           | -            | an immediate                    | the name `$foo`                 |
| `.word $4`, `.long $foo + 4` | the names    | the names                       | `$4` an argument, `$foo` a name |
| `$x:`                        | a label      | a label                         | a label                         |
| `movw r0, $:lower16:x`       | -            | an error, as in both assemblers | an error                        |

As a limit, `.pad $4` reads `$4` as a name, while GNU as reads the immediate 4 there.

### Quoted names

A quoted name is a symbol where a symbol is needed. That is a label (`"a b":`), an operand, after
`$`, with `@PLT` or `:lo12:`, and in memory operands. GNU as and clang accept all of these on every
target, and GCC's Intel output quotes every symbol. A quoted operand alone stays a string, because
GNU macros take string arguments (`ALTERNATIVE "", "lfence", X86_FEATURE_LFENCE`).

### Symbol types

A `symbol_type` is `%` and a name or a number in every GNU dialect, `#` and a name or a number in
the type of `.type` in ARM and Assembly, where AArch64 and AArch32 read a mid-line `#`, and `@` and
a name or an `integer` in x86 (GAS) and Assembly
(`.type f, %function`, `.type f, %STT_FUNC`, `.type f, %2`, `.section .c,"a",@0x70000001`). Any name
reads, because both assemblers parse one before they check it. GNU as rejects `%Function` and warns
on LLVM's `%llvm_lto`, and clang rejects GNU as's `%exidx`. GNU as reads a number for both
directives, and clang for a section type only (`%2` is an error to clang). No list of ELF type names
is kept.

Mach-O section types are names, so `regular`, `cstring_literals` and `symbol_stubs` are identifiers.
The types that start with a digit (`4byte_literals`, `8byte_literals`, `16byte_literals`) do not
match the identifier pattern of `lexical.js`. They are scanner words, from a table generated from
GNU as's `bfd_mach_o_section_type_name` and clang's `SectionTypeDescriptors`. Both assemblers
compare the type as written, so `4BYTE_LITERALS` is no type.

## C preprocessor lines

A line that starts with a C preprocessor directive, indented or not, is a `preproc_line`, or a
`preproc_define` for `#define`. After a label or a `;` a `#` follows the dialect's comment rules,
because the preprocessor recognizes directives only at the start of a line.

The directives are the generated table `ASM_GNU_CPP_DIRECTIVES`, read from the cases of clang's
`HandleDirective` (`clang/lib/Lex/PPDirectives.cpp`). The handler each word calls gives its form:

| Form                               | Words                                                                                                                                                                                |
| ---------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Name, parameters and value         | `define`                                                                                                                                                                             |
| A C expression                     | `if`, `elif`                                                                                                                                                                         |
| A header name or string, then text | `include`, `include_next`, `import`, `embed`                                                                                                                                         |
| Text                               | `ifdef`, `ifndef`, `elifdef`, `elifndef`, `else`, `endif`, `undef`, `line`, `error`, `warning`, `pragma`, `ident`, `sccs`, `assert`, `unassert`, `__public_macro`, `__private_macro` |

GCC's directives are a subset of these (GCC 16.2). Two rows hold directives of one preprocessor
only. clang names `assert` and `unassert` but passes them to the assembler, and GCC implements them.
clang reads `__public_macro` and `__private_macro` when modules are on, and GCC passes them on.

clang's other words are left out, and those lines read as comments, as the assembler reads them.
`module` and `__preprocessed_module` are directives only after a C++ `module` keyword, never after
`#`. `__preprocessed_import` needs C++ modules. `__include_macros` is an error outside clang's own
buffers, and GCC does not know it. The generator stops if any of these facts changes, and on a
handler it has no form for.

Directive lines are preprocessor lines, comments are comments, and every other line parses as
assembly, in every branch of a conditional group. No condition is evaluated, `#if 0` included. C
text outside a comment is an error, such as C declarations in an `#ifdef` group.

The directive word is compared as written, so `#DEFINE` is a comment. It ends where a C identifier
ends. `.` and `$` are not identifier characters in assembler-with-cpp mode, so `#endif.x` is
`#endif` with the argument `.x`.

After the directive the scanner reads the rest of the line as the preprocessor does in
assembler-with-cpp mode (GCC 16.2 and clang 22.1, `-E -x assembler-with-cpp`):

- Only `//` and `/*` start comments. `#`, `@` and `;` are text, so `#define SEP ;` and
  `#define STR(x) #x` keep their arguments.
- `"` starts a literal that ends at the next unescaped `"` or at the line end. `'` starts one that
  ends at the next `'` or at the line end.
- After `#include`, `#include_next`, `#import` and `#embed`, `<...>` is one header name, and the
  `//` in `<a//b.h>` is no comment. An unclosed `<` is a header name being typed.
- A backslash before a newline joins the two lines everywhere, inside literals and `//` comments
  too, also with blanks between the backslash and the newline. Outside literals a backslash has no
  other effect.

A `preproc_define` has the macro's `name`, its `parameters` when `(` follows the name without a
blank, and its `value`, the rest of the line as above. The name takes the characters of a C
identifier. `#define a.b 1` defines `a` with the value `.b 1`, `#define a$b 1` defines `a` with the
value `$b 1`, and `#define P (x)`, with a blank before the parenthesis, defines `P` as `(x)`.
Parameters are names, `...`, or GNU's named variadic form `args...`. A `#define` without a name is
complete while it is typed. One whose name is not an identifier (`#define 1 2`, `#define $x 1`) is
an error, as for the preprocessor. The argument of `#if` and `#elif` is a `preproc_condition`, a C
expression.

Comments after the directive are `preproc_comment` children of the line, and trailing blanks belong
to the line. An unclosed `/*` there runs to the end of the input, as the preprocessor reads it. A
cursor at the end of `#endif /* X */`, also after trailing blanks, is in the `preproc` scope.

As a limit, a directive word split by a join and a comment between `#` and the word
(`# /* c */ define N`) make a directive to the preprocessor and a comment line here.

## C macro calls

In `.S` files the C preprocessor runs before the assembler, and the source holds C macro calls
(`PER_CPU_VAR(x)`, `USER(9f, ldr x0, [x1])`, `L(loop)`). The GNU-syntax languages read them by these
rules:

| Construct                          | Reading                                                                                                                                                                                                                                                                                                                                                                                                                                                         |
| ---------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `name(`                            | `macro_call` with the fields `function` and `arguments`, except AT&T memory, whose parentheses start with a register, or with a comma that an index or a scale follows (`sym(%rip)`, `t(,%rax,8)`, `4(,1)`). Otherwise `(,` opens a call whose first argument is empty (`F(, x y)`)                                                                                                                                                                             |
| `name (`                           | a call (`.word F (1)`), and two arguments where GNU as keeps the blank in a macro list (`m F (1)` in x86 (GAS) and Assembly)                                                                                                                                                                                                                                                                                                                                    |
| statement `name(...)`              | a call statement when the parentheses end the statement at a line end, separator or comment, also after x86 decorators, which become `decorator` children (`_ASM_EXTABLE(1b, 3b)`, `ENTRY_P2ALIGN (STRCHR, 5)`, `CMP_R1_S2_VMM (%VMM(0), (%rsi), %VMM(1), %k1){%k2}`)                                                                                                                                                                                           |
| statement `name(...)` and operands | an `instruction` whose `mnemonic` is the call, when `(` follows the name directly and a blank and an operand follow the parentheses (`__ASM_SIZE(push,) %__ASM_REG(dx)`, `W(svc) #0` in ARM)                                                                                                                                                                                                                                                                    |
| instruction name before `(`        | a call when `(` follows directly (`PLD( pld [r1] )`, `BX(ip)`), and the instruction when a blank separates them (`lgdt (%eax)`)                                                                                                                                                                                                                                                                                                                                 |
| `name(...):`                       | a `label` whose `name` is the call (`L(loop):`)                                                                                                                                                                                                                                                                                                                                                                                                                 |
| line end inside a call             | after `,`, a separator or a binary operator the next line goes on, at any nesting depth inside the call. Any other line end closes the call                                                                                                                                                                                                                                                                                                                     |
| argument                           | empty, one token or a run of tokens, split at commas outside parentheses, as cpp splits it ([cpp.md](sources/cpp.md#macro-calls))                                                                                                                                                                                                                                                                                                                               |
| token                              | a token of a macro call argument ([Call arguments](#call-arguments)), `;`, `[`, `]` and the assembler's comment characters, which mean nothing to cpp. A name is a cpp name, letters, digits and `_`, so `.L1` is `.` and `L1`, `a.b` is `a`, `.` and `b`, `$1` is `$` and `1`, and `LP_SIZE@%RDI_LP` is `LP_SIZE`, `@` and a register ([cpp.md](sources/cpp.md#names)). A `\` argument or `\()` glued to a name joins it in a `concatenation` (`name\()_neon`) |
| digit word                         | an assembler number when one matches the whole word (`1f`, `1.5`, `1e+5`), otherwise a pp-number                                                                                                                                                                                                                                                                                                                                                                |
| pp-number                          | one `identifier`, an assembler number token followed by the scanner's glued text (`128_more`, `28bytes`)                                                                                                                                                                                                                                                                                                                                                        |
| call glued to a name               | a `concatenation` where a value stands (`.word F(x).y`)                                                                                                                                                                                                                                                                                                                                                                                                         |

Arguments go on to the next line after `,`, `;` or an operator, and a blank may stand between the
macro name and `(`. The rule for instruction names before `(` chooses by shape, because the reading
of the preprocessor depends on `#define`s the parser does not see. Inside a `.macro` call argument a
name glued to `(` is a call too, because cpp expands it before the assembler reads the macro call
(`ALTERNATIVE "", __stringify(a; b), X`). Other parentheses group as GNU as groups them
([Call arguments](#call-arguments)). A SystemTap probe argument (`4@%eax`, `-4@8(%esp)`) is a run
like any other.

The glued text of a pp-number takes the dialect's name characters, `$` included in GNU syntax. GCC
and clang in assembler mode end a pp-number at `$`. A sign ends the glued text, so `0x1e+2` is an
expression.

The scanner state holds the number of open calls. A call marker raises it. The call's `)`, read by
the scanner, and the call's zero-width closing token lower it. Every comma that separates items
(`callComma`), every separator and every binary operator may be followed by the call's line end,
`_call_newline`, a hidden token the scanner returns only while the count is positive. Anywhere else
a line end closes the call, so `m (` or `WRAP(nop` at the end of a line being typed leaves the
lines below as they were. In 265 multi-line calls of the Linux, glibc and FFmpeg sources, every
line inside a call ends with `,`, `;`, an operator or a join. Outside error recovery a call
therefore never crosses a line end it did not take as `_call_newline`. During recovery every
token is valid, so a line end while a call is open closes the call there, one call per token, and
recovery cannot carry a call over a line end. The rule needs no column: tree-sitter computes the
column by reading the line again from its start, which would cost every token in a long line.

The top-level tokens are `_end`, the instruction name that starts a statement, the macro name and
the directive keywords. None of them is valid inside a call, which `test/c/calls.c` checks by
walking the parse table of each GNU grammar from every call marker to its closing tokens. Error
recovery can pop the parser back before a call marker while tree-sitter keeps the scanner state of
a later token, so the count can stay positive at the top level. Where a top-level token is valid
while the count is positive, the scanner returns `_call_reset`, a zero-width hidden extra token
that sets the count to zero. An instruction name, a macro name or a directive keyword read during
error recovery sets it to zero as well.

Limits:

- `push(%rax)` reads as a call.
- `F(x)y` reads as one concatenation. cpp puts a blank before `y` when the expansion ends in a name.
