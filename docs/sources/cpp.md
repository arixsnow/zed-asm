# C preprocessor

How the C preprocessor reads a `.S` or `.sx` file before the assembler, in assembler mode. GCC's is
libcpp in `references/gcc/libcpp` (`CLK_ASM`), clang's is `llvm/clang/lib/Lex`
(`LangOpts.AsmPreprocessor`). The two agree on every rule below.

## Lines

libcpp `lex.cc` `_cpp_clean_line`, clang `Lexer.cpp` `getEscapedNewLineSize`.

- A backslash followed by optional blanks (space, tab, FF, VT) and the line end joins the next line.
  Blanks between the backslash and the line end draw a warning.
- The join applies everywhere, comments and strings included.

## Comments

libcpp `lex.cc` `_cpp_lex_direct`, clang `Lexer.cpp` `LexTokenInternal`.

- `/*` to `*/` is a comment, across lines. A `/*` without its `*/` runs to the end of the file and
  is an error: libcpp `_cpp_skip_block_comment` returns at the end of the buffer and
  `_cpp_lex_direct` reports "unterminated comment", clang `Lexer.cpp` `SkipBlockComment` reports
  `err_unterminated_block_comment`.
- `//` to the line end is a comment.
- The assembler's own comment characters (`#`, `@`, `;`) mean nothing to the preprocessor. A `'`
  or `"` without its closing quote is no error in assembler mode, so `'a` passes through.

## Directives

libcpp `directives.cc` `_cpp_handle_directive`, clang `PPDirectives.cpp` `HandleDirective`.

- A line whose first token is `#`, blanks before it allowed, is a directive line.
- A known directive (`#define`, `#include`, `#if` and the others) is processed.
- `#` followed by a number is not a line marker in assembler mode. The line passes through to the
  assembler, which reads it as a line marker or a comment.
- `#` followed by an unknown word, or by anything else, passes through without an error, because
  `#` may start an assembler comment or pseudo-op.

## Names

clang `Lexer.cpp` `isAsciiIdentifierStart`, `isAsciiIdentifierContinue` and `isAllowedIDChar`,
and libcpp `lex.cc` `forms_identifier_p`. In assembler mode a name starts with an ASCII letter or
`_` and goes on with these and digits. `$` is no name character there: clang's `DollarIdents`
defaults to off with `-x assembler-with-cpp` (`Options.td`, `!asm_preprocessor`), and GCC's
`-lang-asm` turns `dollars_in_ident` off (`c-opts.cc`). Bytes from 128 up are not name characters
either, so `.`, `?`, `@` and `$` end a name.

## Macro calls

A name defined by `#define` is replaced wherever it appears outside comments and strings, so it may
stand for a register, an operand or any part of a line. A function-like macro is called with `(`
after its name, and its arguments split at commas outside nested parentheses.
