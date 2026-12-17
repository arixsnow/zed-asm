# nasm

How nasm reads a source file, from the nasm head in `references/nasm`. Each section names the
routines it is taken from. [yasm.md](yasm.md) lists where yasm differs.

## Lines

`asm/preproc.c` `line_from_file`.

- A line ends at LF, CR LF or CR.
- A backslash right before the line end joins the next line to it. A blank after the backslash
  stops the join. The join also applies inside comments and strings.
- Byte 0x1A ends the line.

## Preprocessor tokens

`asm/preproc.c` `tokenize`. The character classes are in `nasmlib/nctype.c` `ctype_tab_init`.

| Token         | Form                                                                                                                     |
| ------------- | ------------------------------------------------------------------------------------------------------------------------ |
| blank         | a run of space, tab, VT, FF and CR. A run before the line end or before a comment is dropped                             |
| comment       | `;` to the line end                                                                                                      |
| name          | a letter, `_`, `.`, `@`, `?` or a byte from 128 to 255, then any of these, digits, `$`, `#` and `~`                      |
| escaped name  | `$` and a name character, as in `$eax`. `$` and a digit is a number instead                                              |
| `?`           | a `?` that no name character follows                                                                                     |
| string        | `'...'` or `"..."`, closed by the same quote. `` `...` `` also takes backslash escapes. An unclosed string ends the line |
| number        | a digit or `$`, then letters, digits and `_`. See below                                                                  |
| `$`, `$$`     | `$` or `$$` that no name character follows                                                                               |
| percent token | see the next table                                                                                                       |
| operator      | `<<<` `>>>` `<=>` `<<` `>>` `//` `<=` `>=` `<>` `!=` `==` `&&` `\|\|` `^^`, or any other single character                |

A number also takes:

- `e` or `E` followed by `+` or `-`, unless the number is hex.
- `p` or `P`, optionally followed by `+` or `-`.
- `.` when the next character (after any `_`) is a digit, a hex digit in a hex number, `e` in a
  number that is not hex, or `p`. Otherwise `.` ends the number, so `1.nolist` is the number `1`
  and the name `.nolist`.

Percent tokens:

| Token                                  | Form                                                                                  |
| -------------------------------------- | ------------------------------------------------------------------------------------- |
| `%+`                                   | paste, when no digit follows                                                          |
| `%1`, `%10`, `%+1`, `%-1`              | macro parameter                                                                       |
| `%{...}`                               | to the matching `}`, strings skipped. `%{1}` and `%{:1}` are parameters, others names |
| `%[...]`                               | indirect name, to the matching `]`                                                    |
| `%?`, `%??`, `%*?`, `%*??`             | the name of the current macro                                                         |
| `%!name`, `%!"text"`                   | environment variable                                                                  |
| `%,`                                   | conditional comma                                                                     |
| `%name`, `%%name`, `%$name`, `%$$name` | preprocessor name, macro-local name, context-local name                               |
| `%%`                                   | the `%%` operator                                                                     |
| `%`                                    | the `%` operator                                                                      |

## Line kinds

`asm/preproc.c` `pp_tokline`, `do_directive` and `expand_mmacro`, then `asm/nasm.c`
`assemble_file`. nasm checks a line in this order:

1. `#` as the first character makes a line marker.
2. A directive name from `asm/pptok.dat` as the first token after blanks makes a preprocessor
   directive. A directive name that is also a preprocessor function (`%depend`, `%null`,
   `%pathsearch`, `%strcat`, `%strlen`) and is followed by `(` is a function call instead. A name
   that starts with `%if` or `%elif` and is no directive is an error.
3. Single-line macros in the line are expanded.
4. A first name, or a name after one label (`name` or `name:`), that is a multi-line macro makes
   a macro call.
5. `[` as the first token makes a bracket directive.
6. Any other line is a statement.

The `@` entries of `pptok.dat` (`arg`, `if`, `include` and others without `%`) are directives only
with `-t`.

## Line markers

`asm/preproc.c` `line_directive`.

```nasm
%line 12+1 file.asm
# 12 "file.c" 1 3
```

- After `%line`, or after `#` as the first character, comes a number. A `+` or `-` and a second
  number may follow it, written without blanks.
- The file name is a string or the rest of the line. Anything after a string is ignored.
- A missing number, or a sign without a number after it, is an error. `#define X 1` is an error.

## Preprocessor directives

`asm/preproc.c` `do_directive`, `if_condition`, `tlist_filename` and the routines named below. A
directive name has a case-insensitive form with `i` after `%` (`%idefine`), and each `%if` test has
a negated form with `n` (`%ifndef`). Arguments are macro-expanded before they are read, except
where the table says a name.

| Directive                                           | Arguments                                                                               |
| --------------------------------------------------- | --------------------------------------------------------------------------------------- |
| `%define`, `%xdefine`, `%defalias`                  | a name, a parameter list touching it, then the value tokens                             |
| `%undef`, `%undefalias`                             | a name                                                                                  |
| `%assign`                                           | a name and an expression                                                                |
| `%defstr`, `%deftok`                                | a name and tokens. `%deftok` needs a string                                             |
| `%strlen`                                           | a name and a string                                                                     |
| `%strcat`                                           | a name and strings, separated by commas or blanks                                       |
| `%substr`                                           | a name, a string, a start expression and an optional length expression, comma-separated |
| `%pathsearch`                                       | a name and a file name                                                                  |
| `%include`, `%require`, `%depend`                   | a file name. Tokens after it are ignored with a warning                                 |
| `%use`                                              | a package name, as a name or a string                                                   |
| `%push`, `%repl`, `%pop`                            | an optional context name                                                                |
| `%error`, `%warning`, `%fatal`, `%note`             | message tokens, usually one string                                                      |
| `%if`, `%elif`                                      | an expression                                                                           |
| `%ifdef`, `%ifdefalias`, `%ifctx`                   | names                                                                                   |
| `%ifidn`, `%ifidni`                                 | two token lists separated by one comma                                                  |
| `%ifid`, `%ifnum`, `%ifstr`, `%iftoken`, `%ifempty` | tokens                                                                                  |
| `%ifmacro`                                          | a name and an optional parameter count, as in `%macro`                                  |
| `%ifenv`                                            | names, strings or `%!` tokens                                                           |
| `%iffile`                                           | a file name                                                                             |
| `%ifdirective`                                      | a directive name, as a name or a string                                                 |
| `%ifusable`, `%ifusing`                             | a package name, as a name or a string                                                   |
| `%else`, `%endif`                                   | none. Tokens are ignored with a warning                                                 |
| `%macro`, `%rmacro`, `%unmacro`                     | a macro header, see below                                                               |
| `%endmacro`, `%endm`, `%exitmacro`                  | none                                                                                    |
| `%rep`                                              | an optional `.nolist`, then a count expression                                          |
| `%endrep`, `%exitrep`                               | none                                                                                    |
| `%rotate`                                           | an expression                                                                           |
| `%arg`, `%local`                                    | comma-separated `name:type` pairs                                                       |
| `%stacksize`                                        | one of `flat`, `flat64`, `large`, `small`                                               |
| `%clear`                                            | optional words that select what to clear (`all`, `define`, `macro`, `alias` and others) |
| `%aliases`                                          | a boolean word                                                                          |
| `%pragma`                                           | a namespace name and its tokens                                                         |
| `%line`                                             | see Line markers                                                                        |
| `%null`                                             | anything                                                                                |

A file name is a string after expansion, so a macro name that expands to a string is valid.

## Macro headers

`asm/preproc.c` `parse_mmacro_spec`.

```nasm
%macro name 1-3+.nolist default2, default3
```

- The name is a name, after `%` tokens are expanded.
- The count is `n`, `n-m` or `n-*`. A `+` (the last parameter takes the rest of the line) and
  `.nolist` may follow. These parts touch each other.
- The rest of the line holds the default arguments, split as call arguments.

## Single-line macro parameters

`asm/preproc.c` `parse_smacro_template`.

- A parameter list is a `(` that touches the name. After a blank, `(` starts the value.
- Parameters are separated by commas. Each one is a name with flags in front of it: `=` (evaluate),
  `&` (make a string), `&&` (make a string unless already one), `!` (keep blanks), `+` (take the
  rest, last parameter only). After `=`, `/` and radix letters (`b y d t o q h x s u`) may follow.
- Blanks may stand anywhere in the list.

## Call arguments

Multi-line calls: `asm/preproc.c` `count_mmac_params` and `expand_mmacro`.

- Arguments start after the macro name and split at each comma.
- An argument that starts with `{` runs to its matching `}`, and only a comma may follow it. No
  other bracket groups anything, so `m (a, b)` has the arguments `(a` and `b)`.
- An argument may be empty and may hold any tokens.
- A last parameter with `+` takes the rest of the line, commas included.
- A call may follow one label, `name` or `name:`.

Single-line calls: `asm/preproc.c` `parse_smacro_args`.

- `name(` starts the arguments, and the matching `)` ends them.
- Arguments split at commas outside nested parentheses and braces.
- An argument that starts with `{` runs to its matching `}`. Brackets do not group.

## Statements

`asm/parser.c` `parse_line`.

1. An optional label, a name followed by an optional `:`. An instruction name followed by `:` is a
   label. A label alone on a line without `:` is valid with a warning.
2. Any number of prefixes (prefix words, `strict`, segment registers) and `times` with an
   expression.
3. An instruction or pseudo-instruction. Prefixes without one are valid.

A second label is an error. `name equ expression`, with or without the `:`, defines a constant.

## Data operands

`asm/parser.c` `parse_eops`, for `db` to `do`, `dy`, `dz`, `resb` and the others, and `incbin`.

- Operands are separated by commas.
- `?` reserves space.
- A string followed by a comma or the line end is string data. Otherwise it is part of an
  expression.
- A size word (`byte` and the others) sets the element size, and a `(` list may follow it.
- `%(` starts a list. `expression dup` repeats the operand or list after it.
- A float constant may have a sign.
- A string function (`__?utf16?__` and the others) takes a string, optionally in parentheses.
- Anything else is an expression.
- `incbin` takes a file name string, then up to two numbers.

## Instruction operands

`asm/parser.c` `parse_line`, the operand loop.

- Operands are separated by commas.
- Braced prefixes (`{evex}`) may stand before the first operand.
- A braced constant (`{rn-sae}`) is an operand of its own and needs no comma after it.
- Size and special words may stand before an operand: `byte`, `word`, `dword`, `qword`,
  `tword`, `oword`, `yword`, `zword`, `to`, `strict`, `far`, `near`, `short`, `abs`.
- A memory operand is `[` to `]`, or an expression followed by `[`. Inside it, size, special and
  prefix words may stand before the expression. `segment:` overrides the segment. A comma inside
  the brackets starts an index part (`[base, index*scale]`).
- `register:register` is a register pair. `expression:expression` outside brackets is a far
  address.
- Decorators (`{k1}`, `{z}`, `{1to8}`) may follow an operand.

## Expressions

`asm/eval.c` `evaluate`, from the lowest precedence to the highest:

| Level | Operators                                                                |
| ----- | ------------------------------------------------------------------------ |
| 1     | `expression wrt unary`                                                   |
| 2     | `?` `:` (conditional, right to left)                                     |
| 3     | `\|\|`                                                                   |
| 4     | `^^`                                                                     |
| 5     | `&&`                                                                     |
| 6     | `=` `==` `<>` `!=` `<` `>` `<=` `>=` `<=>`                               |
| 7     | `\|`                                                                     |
| 8     | `^`                                                                      |
| 9     | `&`                                                                      |
| 10    | `<<` `>>` `<<<` `>>>`                                                    |
| 11    | `+` `-`                                                                  |
| 12    | `*` `/` `%` `//` `%%`                                                    |
| 13    | unary `-` `+` `~` `!`, `seg`, `__?ilog2*?__`, float and string functions |

The operands are names, numbers, strings, registers, `$`, `$$` and parenthesized expressions.

## Assembler tokens

`asm/stdscan.c` `stdscan_token`. These differ from the preprocessor tokens:

- A name that is a keyword reads as its keyword: register, instruction, prefix, size word or
  special word. The keyword tables come from nasm ([scanner.md](../scanner.md#sources)).
- `{` to `}` is one decorator or braced-constant token.
- A number is a digit, or `$` and a digit (`dollarhex`, on by default in `reset_global_defaults`),
  then letters, digits, `_` and `.`, with a sign after `e` or `p`. It is a float when it holds `.`
  or `p`, or an `e` before any `h` or `x` that a sign follows or that no `h` or `x` follows later.
  Otherwise it is an integer.

Integers, `nasmlib/readnum.c` `readnum`. The radix letters (`radix_letter`) are `b` and `y` for 2,
`o` and `q` for 8, `d` and `t` for 10, `h` and `x` for 16, in any case. `_` may stand anywhere among
the digits.

| Form   | Text                                                | Example                 |
| ------ | --------------------------------------------------- | ----------------------- |
| prefix | `0`, a radix letter, then at least one digit or `_` | `0x1f`, `0b101`, `0q17` |
| `$`    | `$`, then hex digits                                | `$0ff`                  |
| suffix | digits, then a radix letter                         | `0ffh`, `101b`, `17o`   |
| plain  | decimal digits                                      | `12`, `1_000`           |

When a number has both a prefix and a suffix, the higher radix wins and the other letter is a
digit: `0x1b` is hex 1b, and `0b1h` is hex b1. Equal radixes, or a digit outside the radix, are an
error.

Floats, `asm/floats.c` `float_const`:

| Form         | Text                                                                                                                                                                                                  | Example             |
| ------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------- |
| decimal      | digits, `.`, digits, and an optional exponent of `e`, a sign and digits (`ieee_flconvert`)                                                                                                            | `1.5`, `1e10`, `1.` |
| radix prefix | `0x` `0h` `0o` `0q` `0b` `0y` or `$`, digits of that radix with an optional `.`, and an optional exponent of `p`, a sign and decimal digits (`ieee_flconvert_bin`). `0d` and `0t` take a decimal body | `0x1.8p3`, `0b1.1`  |
| packed BCD   | decimal digits then `p`, or `0p` then decimal digits (`to_packed_bcd`)                                                                                                                                | `1234p`, `0p1234`   |

`__?nan?__`, `__?qnan?__`, `__?snan?__` and `__?infinity?__` are special names that read as floats.

Backquote strings, `asm/quote.c` `nasm_unquote_anystr`. `'...'` and `"..."` take no escapes.

| Escape                                                     | Value                                              |
| ---------------------------------------------------------- | -------------------------------------------------- |
| `\a` `\b` `\e` `\f` `\n` `\r` `\t` `\v`                    | the control character                              |
| `\` and 1 to 3 octal digits, `\o` and 1 to 3 octal digits  | the byte                                           |
| `\x` and 1 or 2 hex digits, `\d` and 1 to 3 decimal digits | the byte                                           |
| `\u` and 1 to 4 hex digits, `\U` and 1 to 8                | the character in UTF-8                             |
| `\x{...}`, `\o{...}`, `\d{...}`, `\u{...}`, `\U{...}`      | the same, with any number of digits between braces |
| `\^` and a character                                       | the control character (`\^?` is DEL)               |
| `\` and any other character                                | the character                                      |

A numeric escape with no digit, or a braced one without its `}`, is no escape: the backslash is
dropped and the rest reads as text.

## Directives

`asm/directiv.c` `parse_directive_line` and `process_directives`.

The bracket form `[name value]` holds the directive name, then the value up to `]`. Strings are
skipped while looking for `]`. A `;` or the line end before `]` is an error, and tokens after `]`
warn.

The forms without brackets are multi-line macros from `macros/standard.mac` and `output/*.mac`.
Their arguments split as call arguments, by the parameter count of the macro:

| Macro                                                       | Count  | Expands to                                       |
| ----------------------------------------------------------- | ------ | ------------------------------------------------ |
| `section`, `segment`, `absolute`, `bits`, `cpu`, `default`  | `1+`   | `[name all arguments]`                           |
| `extern`, `global`, `static`, `required`, `common`, `float` | `1-*`  | one `[name argument]` per argument               |
| `sectalign`                                                 | `1+`   | `[sectalign argument]`, or an `on`/`off` setting |
| `struc`                                                     | `1-2`  | `[absolute offset]`, the offset defaulting to 0  |
| `endstruc`, `iend`                                          | `0`    | the structure end                                |
| `istruc`                                                    | `1`    | a structure instance start                       |
| `at`                                                        | `1-2+` | padding to the field, then the second argument   |
| `align`, `alignb`                                           | `1-2+` | `times` padding with the second argument         |
| `use16`, `use32`, `use64`                                   | `0`    | `[bits n]`                                       |
| `incbin`                                                    | `1-2+` | `incbin` with the file path                      |
| output formats: `osabi`, `org`, `group`, `export`, `import` | `1+`   | `[name all arguments]`                           |

The values:

| Directive                                  | Value                                                                |
| ------------------------------------------ | -------------------------------------------------------------------- |
| `section`, `segment`                       | a section name up to the first blank, then the output format's words |
| `global`, `extern`, `static`, `required`   | a name, then an optional `:` and the output format's special text    |
| `common`                                   | a name, a size number, then an optional `:` and special text         |
| `absolute`, `sectalign`                    | an expression                                                        |
| `bits`                                     | `16`, `32` or `64`                                                   |
| `default`                                  | words `rel`, `abs`, `bnd`, `nobnd`, with `fs:` or `gs:` before them  |
| `cpu`, `warning`, `float`, `list`, `debug` | words of their own                                                   |
