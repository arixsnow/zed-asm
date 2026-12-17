# yasm

How yasm reads NASM syntax, from the yasm head in `references/yasm`, where it differs from
[nasm.md](nasm.md). The preprocessor is `modules/preprocs/nasm/nasm-pp.c`, the assembler scanner
`modules/parsers/nasm/nasm-token.re` and the parser `modules/parsers/nasm/nasm-parse.c`. yasm's GNU
syntax parser is not a source, because x86 (GAS) reads for GNU as and clang.

## Lines

`nasm-pp.c` `read_line` and `prepreproc`.

- A backslash right before LF or CR LF joins the next line, as in nasm.
- Byte 0x1A ends the line, and the rest of the physical line is dropped.
- A line that starts with `#` and a blank is a line marker. The number is read with `atoi`, so any
  text after `# ` is accepted. A `#` with no blank after it is no line marker.

## Preprocessor tokens

`nasm-pp.c` `tokenise`. The character classes are in `modules/preprocs/nasm/nasm.h`.

| Token    | Difference from nasm                                                                                                                                                                                                     |
| -------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| name     | ASCII only. A name starts with a letter, `_`, `.`, `?` or `@`                                                                                                                                                            |
| string   | `'...'` and `"..."` only. A backquote is an operator                                                                                                                                                                     |
| number   | decimal `12`, binary `101b`, octal `17q` or `17o`, hex `0ffh`, `0xff`, or `$` and a digit followed by at least one hex digit (`$0f`). The letters take any case. `_` may follow the first digit in binary, octal and hex |
| percent  | `%1`, `%+1`, `%-1`, `%{...}`, `%name`, `%!name`, `%%name`, `%$name`, and a lone `%` or `%%`                                                                                                                              |
| operator | the two-character operators of nasm, without `<<<`, `>>>` and `<=>`                                                                                                                                                      |

## Preprocessor directives

`nasm-pp.c` `directives`, `do_directive`.

yasm has `%arg`, `%assign`, `%clear`, `%define`, `%else`, `%endif`, `%endm`, `%endmacro`,
`%endrep`, `%error`, `%exitrep`, `%include`, `%line`, `%local`, `%macro`, `%pop`, `%push`, `%rep`,
`%repl`, `%rotate`, `%stacksize`, `%strlen`, `%substr`, `%undef`, `%warning`, `%xdefine`, the `i`
forms of `%assign`, `%define`, `%macro` and `%xdefine`, and the `%if` and `%elif` tests `ctx`,
`def`, `id`, `idn`, `idni`, `macro`, `num`, `str` with their `n` forms. `%scope` and `%endscope`
are yasm's own.

`%line` takes `n[+m] [file]`. A `-m` increment is not read.

## Call arguments

`nasm-pp.c` `count_mmac_params` and `expand_smacro`. Multi-line and single-line call arguments split
as in nasm.

## Statements

`nasm-parse.c` `parse_line`.

- One optional label, a name with an optional `:`. A second label is an error.
- `times`, `equ` and prefixes as in nasm.
- `[name value]` is a directive. A `:` inside it starts extra values (`[section .text : align=16]`).
- The forms without brackets are the macros of `modules/parsers/nasm/nasm-std.mac` and
  `modules/objfmts/*/*-nasm.mac`, with the same parameter counts as nasm.

## Directive values

`nasm-parse.c` `parse_directive_valparams`. A bracket directive's values are separated by commas
or blanks. Each is a string, a name, `name=value` or an expression.

## Assembler tokens

`nasm-token.re`.

| Token   | Form                                                                                                                                                                                                                     |
| ------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| number  | decimal `12`, binary `101b`, octal `17q` or `17o`, hex `0ffh`, `0xff`, or `$` and a digit followed by at least one hex digit (`$0f`). The letters take any case. `_` may follow the first digit in binary, octal and hex |
| float   | digits, `.`, optional digits, and an optional exponent of `e` or `E`, a sign and at least one digit                                                                                                                      |
| name    | `[A-Za-z_?@][A-Za-z0-9_$#@~.?]*`, a `.` name for a local label, or `$` and name characters                                                                                                                               |
| string  | `'...'` or `"..."`                                                                                                                                                                                                       |
| comment | `;` to the line end                                                                                                                                                                                                      |

There are no decorators. A `{` is an error.

## Expressions

`nasm-parse.c` `parse_expr` to `parse_expr6`, from the lowest precedence to the highest:

| Level | Operators                          |
| ----- | ---------------------------------- |
| 1     | `wrt`, and `:` in directive values |
| 2     | `\|`                               |
| 3     | `^`                                |
| 4     | `&`                                |
| 5     | `<<` `>>`                          |
| 6     | `+` `-`                            |
| 7     | `*` `/` `%` `//` `%%`              |
| 8     | unary `+` `-` `~`, `seg`           |

Comparisons and logical operators are read only in preprocessor conditions.

## Data operands

`nasm-parse.c` `parse_exp`. `db` and the others take expressions, strings, floats and `?`. `dup`
is read only in MASM mode. `incbin` takes a file name string, then up to two expressions.
