# clang

How clang's integrated assembler reads a source file, from the LLVM head in `references/llvm`. The
lexer is `llvm/lib/MC/MCParser/AsmLexer.cpp` and the parser `llvm/lib/MC/MCParser/AsmParser.cpp`.
Each target's comment and separator strings are in its `MCTargetDesc/*MCAsmInfo.cpp`.

## Comments and separators

`AsmLexer::LexToken`, `isAtStartOfComment`, `isAtStatementSeparator` and `LexSlash`.

| Target      | Comment | Separator | `//` and `/* */` |
| ----------- | ------- | --------- | ---------------- |
| x86 ELF     | `#`     | `;`       | yes              |
| AArch64 ELF | `//`    | `;`       | yes              |
| AArch32 ELF | `@`     | `;`       | yes              |
| arm64 Apple | `;`     | `%%`      | yes              |

- The comment string starts a comment to the line end anywhere outside a string.
- `//` starts a comment to the line end, and `/*` one that ends at `*/`.
- `#` at the start of a statement is a line marker when it is at the start of the line and an
  integer and a string follow (`# 12 "file.c"`). Otherwise it starts a comment to the line end.
- There is no line join.

## Tokens

`AsmLexer::LexToken`, `LexIdentifier`, `LexDigit`, `LexFloatLiteral`, `LexHexFloatLiteral`,
`LexQuote`, `LexSingleQuote` and `LexSlash`, `AsmLexer.h` `isIdentifierChar`, and the target's
`MCAsmInfo`. The MASM, HLASM and Motorola modes are off on these targets.

Names:

- A name starts with an ASCII letter, `_` or `.`, and continues with ASCII letters, digits, `_`,
  `$`, `.` and `?`. A byte from 128 up is an error ("invalid character in input").
- `@` continues a name where the target reads `@` specifiers and `@` is not its comment string
  (`AllowAtInIdentifier`): x86 on every object format, and AArch64 COFF. Not AArch64 ELF or
  Mach-O, and not AArch32.
- `$`, `@` and `?` start no name (only MASM sets `AllowDollarAtStartOfIdentifier` and the others).
  Where a name is read, `AsmParser::parseIdentifier` joins a `$` or `@` with an identifier or
  integer right after it, so `$foo`, `$1` and `@feat.00` are names.
- `.` alone is the location.

Numbers:

| Form                  | Text                                                                                                                                                                                           | Example              |
| --------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------- |
| decimal               | `1` to `9`, then digits                                                                                                                                                                        | `12`                 |
| octal                 | `0`, then digits. An `8` or `9` is an error                                                                                                                                                    | `017`, `0`           |
| hex                   | `0x` or `0X`, then at least one hex digit                                                                                                                                                      | `0x1f`               |
| binary                | `0b` or `0B`, then at least one binary digit. `0b` followed by no digit is `0` and the name `b`                                                                                                | `0b101`              |
| integer suffix        | after any integer: `U`, then up to two `L`, in any case, ignored (`SkipIgnoredIntegerSuffix`). `1LU` is an error                                                                               | `1u`, `1ULL`         |
| local label reference | an integer, then the name `b` or `f`, which may carry an `@` specifier (`AsmParser::parsePrimaryExpr`). The lexer skips blanks, so `1 b` is one too                                            | `1b`, `0f`, `1b@PLT` |
| float                 | `0` or a decimal number, then `.` and digits, or a decimal number, then `e`. Then an optional `e` or `E`, a sign and digits, which may be missing. A sign right after the fraction is an error | `1.5`, `0.5`, `1e3`  |
| dot float             | `.` and digits, when no name character follows them or an `e` does                                                                                                                             | `.5`, `.5e3`         |
| hex float             | `0x`, hex digits, an optional `.` and hex digits, one digit at least, then `p` or `P`, a sign and decimal digits                                                                               | `0x1.8p3`, `0x.8p1`  |

A float in an expression is its IEEE double's bits as an integer. The float directives
(`parseRealValue`) take an optional sign, then an integer, a float, or `inf`, `infinity` or `nan` in
any case.

Strings and character constants:

- `"..."` runs to its closing quote, across lines (`LexQuote`). `parseEscapedString` warns at a line
  end inside it ("unterminated string; newline inserted").
- Escapes (`parseEscapedString`): `\b`, `\f`, `\n`, `\r`, `\t`, `\"` and `\\`, `\` and 1 to 3
  octal digits, and `\x` with at least one hex digit. Any other escape is an error.
- `'c'` and `'\c'` are character constants, and the closing quote is required (`LexSingleQuote`).
  `\t`, `\n`, `\b`, `\f`, `\r` and `\'` give their value, and any other character itself.
- `/*` without its `*/` is an error ("unterminated comment").

## Statements

`AsmParser::parseStatement`.

1. `name:` or `number:` defines a label. Parsing continues on the same line, so `a: b: nop`
   defines two labels.
2. `name = expression` assigns a symbol.
3. A name that is a macro is a macro call. Macros are checked before directives, so a macro may
   take a directive's name.
4. A name that starts with `.` is a directive. The target parser, the object format parser (ELF or
   Darwin) and the generic parser are tried in that order.
5. Any other name is an instruction for the target parser.

The conditional directives (`.if` and the others) are read even inside a false branch.

## Macro call arguments

`AsmParser::parseMacroArguments` and `parseMacroArgument`.

- Arguments are separated by commas. Outside Apple targets, a blank also separates them, unless
  an operator follows the blank (`m a + b` has one argument). On Apple targets the lexer skips
  blanks, so only a comma separates.
- Parentheses group, so a comma or blank inside `( )` does not separate. An unmatched `(` is an
  error. An unmatched `)` is part of the argument.
- A `=` token inside an argument is an error (`==` is a different token).
- `name=value` sets the parameter `name`. Positional arguments may not follow it.
- A `:vararg` parameter takes the rest of the line.
- With `.altmacro`, `%expression` passes the value and `<text>` passes the text.

## Expressions

`AsmParser::parseBinOpRHS`, `getGNUBinOpPrecedence` and `getDarwinBinOpPrecedence`. Higher numbers
bind tighter.

| GNU precedence | Operators                                         |
| -------------- | ------------------------------------------------- |
| 1              | `\|\|`                                            |
| 2              | `&&`                                              |
| 3              | `==` `!=` `<>` `<` `<=` `>` `>=`                  |
| 4              | `+` `-`                                           |
| 5              | `\|` `^` `&` `!` (`!` between operands is or-not) |
| 6              | `*` `/` `%` `<<` `>>`                             |

| Darwin precedence | Operators                        |
| ----------------- | -------------------------------- |
| 1                 | `&&` `\|\|`                      |
| 2                 | `\|` `^` `&`                     |
| 3                 | `==` `!=` `<>` `<` `<=` `>` `>=` |
| 4                 | `<<` `>>`                        |
| 5                 | `+` `-`                          |
| 6                 | `*` `/` `%`                      |

Unary operators are `-`, `+`, `~` and `!`. Operands are names, numbers, strings, `.`, `$` where it
is the location, and parenthesized expressions. A name may carry a relocation suffix such as
`@PLT` where the target reads one.

## x86 operands

`llvm/lib/Target/X86/AsmParser/X86AsmParser.cpp` `parseOperand`, `parseATTOperand` and
`parseIntelOperand`. The forms are the ones of GNU as ([gas.md](gas.md#x86-operands)).
`X86AsmParser::ParseDirective` reads `.intel_syntax` registers without `%` and `.att_syntax`
registers with `%`. `.intel_syntax prefix` and `.att_syntax noprefix` are errors.

## AArch64 operands

`llvm/lib/Target/AArch64/AsmParser/AArch64AsmParser.cpp` `parseOperand`, with `tryParseVectorList`,
`parseNeonVectorList`, `tryParseMatrixTileList`, `tryParseOptionalShiftExtend` and
`parseSymbolicImmVal`. The forms are the ones of GNU as ([gas.md](gas.md#aarch64-operands)): `#` is
optional before an immediate, and `:name:` starts a relocation. On Apple targets the parser
takes `:name:`, but the Mach-O writer rejects every such specifier
(`MCTargetDesc/AArch64MachObjectWriter.cpp`, "unsupported relocation of modified symbol").

## AArch32 operands

`llvm/lib/Target/ARM/AsmParser/ARMAsmParser.cpp` `parseOperand`, with `parseRegisterList`,
`parseMemory`, `parseShifterImm` and `parsePostIdxReg`. The forms are the ones of GNU as
([gas.md](gas.md#aarch32-operands)). An immediate takes `#` or `$`. `^` may follow a register list,
`!` a base register or an address, and `:` an alignment in an address.

## Directive arguments

`AsmParser::parseStatement` maps a directive to its kind (`DirectiveKindMap`) and calls the parse
function of that kind. `ELFAsmParser`, `COFFAsmParser` and `DarwinAsmParser` add handlers with
`addDirectiveHandler<&Parser::handler>(".name")`, and the targets read theirs in `ParseDirective`
(`X86AsmParser`, `AArch64AsmParser`, `ARMAsmParser`).

`parseStatement` asks three parsers in turn, and the first that takes the directive reads it:

1. The target's `ParseDirective`. Some branches apply only in some object formats (`IsMachO`,
   `IsCOFF`, `IsELF`). A branch that returns `true` without reading a token gives the directive to
   the next parser (`MCTargetAsmParser::parseDirective`); ARM's `.align` does that when an argument
   follows.
2. The parser of the object format: `ELFAsmParser`, `COFFAsmParser` or `DarwinAsmParser`, chosen
   in `AsmParser::Run`. On ELF, `LFIAsmParser` adds `.lfi_rewrite_enable` and
   `.lfi_rewrite_disable` for LFI triples (`MCELFStreamer`).
3. The generic kinds, with the target's `addAliasForDirective` names. `parseStatement` rejects
   `.code16`, `.code16gcc`, `.dc.x` and `.dcb.x` as not supported for the target, so only a target
   that reads them first has them (X86 reads `.code16` and `.code16gcc`).

A handler whose body only returns `TokError` rejects its directive: `parseDirectiveStabs`, so clang
has no `.stabs`.

The languages take these formats: x86 (GAS) ELF, COFF and Mach-O, ARM ELF and COFF, ARM (Apple)
Mach-O.

A handler reads its arguments with the lexer
(`parseExpression`, `parseAbsoluteExpression`, `parseIdentifier`, `parseSymbol`,
`parseEscapedString`, `parseStringToEndOfStatement`, `parseStringToComma`, `parseRegister`), and
almost every one ends with `parseEOL`, which makes any token left an error. No handler leaves text
for a next statement, so where GNU as reads the rest as a statement (`.previous nop`), clang
reports an error. `parseDirectiveEnd` lexes to the end of the file.

For the directives both assemblers have, clang reads the forms of GNU as
([gas.md](gas.md#directive-arguments)), with these differences:

| Directive                                                                    | clang                                                                                          | Handler                                                                           |
| ---------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------- |
| `.abort`                                                                     | optional text to the statement end                                                             | `parseDirectiveAbort`                                                             |
| `.comm`, `.lcomm`                                                            | the comma after the name is required                                                           | `parseDirectiveComm`                                                              |
| `.file`                                                                      | GNU as's form and a `source "text"` part after `md5`                                           | `parseDirectiveFile`                                                              |
| `.thumb_func`                                                                | an optional name                                                                               | `ARMAsmParser::parseDirectiveThumbFunc`                                           |
| `.tlsdesccall`                                                               | a name                                                                                         | `AArch64AsmParser::parseDirectiveTLSDescCall`                                     |
| `.object_arch`                                                               | a name                                                                                         | `ARMAsmParser::parseDirectiveObjectArch`                                          |
| Darwin `.section`                                                            | a segment name, a comma, then the rest of the statement as `section[,type[,attr+attr[,stub]]]` | `DarwinAsmParser::parseDirectiveSection`, `MCSectionMachO::ParseSectionSpecifier` |
| Darwin `.ident`                                                              | the rest of the statement is skipped                                                           | `parseSectionDirectiveIdent`                                                      |
| Darwin section switches (`.const`, `.cstring`, `.objc_class` and the others) | nothing                                                                                        | `parseSectionSwitch`                                                              |

Directives only clang has:

| Form                 | Directives                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   | Handler                                                                                                                                                          |
| -------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| none                 | `.addrsig` `.end_data_region` `.secure_log_reset` `.macros_on` `.macros_off` `.endmacro` `.lfi_rewrite_enable` `.lfi_rewrite_disable` `.cv_fpo_endprologue` `.cv_fpo_endproc` `.cv_filechecksums` `.cv_stringtable`, the Darwin section switches `.rodata` `.tdata` `.tbss` (ELF) `.tlv` `.fvmlib_init0` `.fvmlib_init1` `.thread_init_func` `.thread_local_variable_pointer`, the SEH markers `.seh_endfunclet` `.seh_splitchained` `.seh_trap_frame` `.seh_context` `.seh_ec_context` `.seh_clear_unwound_to_call` `.seh_unwindv2start` `.seh_endprologue_fragment` `.seh_startepilogue_cond` `.seh_nop_w`                                                                                                 | `parseEOL` in each                                                                                                                                               |
| names                | `.addrsig_sym` `.alt_entry` `.cold` `.memtag` `.symbol_resolver` `.weak_def_can_be_hidden` `.weak_anti_dep` `.lto_discard` `.safeseh` `.symidx` `.secnum` `.secoffset` `.loc_label` `.cv_fpo_data` `.target_triple`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          | `parseDirectiveSymbolAttribute`, `parseDirectiveLTODiscard`, the COFF and Darwin handlers                                                                        |
| name and expressions | `.lto_set_conditional name, expr`, Darwin `.tbss name, size[, align]`, `.cg_profile from, to, count`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         | `parseDirectiveSet`, `parseDirectiveTBSS`, `parseDirectiveCGProfile`                                                                                             |
| expressions          | `.align32`, `.prefalign log2, end, nop` or `, fill`, `.cfi_set_ra_state`, `.cv_fpo_stackalloc` `.cv_fpo_stackalign`, `.seh_unwindversion`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    | `parseDirectiveAlign`, `parseDirectivePrefAlign`, `parseDirectiveCFILLVMSetRAState`, `X86AsmParser`, `COFFAsmParser`                                             |
| strings              | `.linker_option "a", "b"`, `.dump "file"`, `.load "file"`, `.cv_string "s"`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  | `parseDirectiveLinkerOption`, `parseDirectiveDumpOrLoad`, `parseDirectiveCVString`                                                                               |
| text                 | `.secure_log_unique`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         | `parseDirectiveSecureLogUnique`                                                                                                                                  |
| word                 | `.data_region` with an optional `jt8`, `jt16` or `jt32`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      | `parseDirectiveDataRegion`                                                                                                                                       |
| words                | `.cv_file N "file" ["checksum" kind]`, `.cv_loc func file [line [column]] [name value]...`, `.cv_func_id`, `.cv_inline_site_id`, `.cv_linetable`, `.cv_inline_linetable`, `.cv_def_range`, `.cv_filechecksumoffset`, `.cv_fpo_proc name size`, `.pseudoprobe guid index type attr [discriminator] [@ caller:probe]... function`                                                                                                                                                                                                                                                                                                                                                                              | the `parseDirectiveCV*` functions, `parseDirectivePseudoProbe`                                                                                                   |
| own syntax           | `.build_version platform, major, minor[, update] [sdk_version major, minor[, update]]`, `.macosx_version_min` `.ios_version_min` `.tvos_version_min` `.watchos_version_min` (the same without the platform), `.loh kind label[, label]...` (the kind a name or a number), `.cfi_llvm_def_aspace_cfa` `.cfi_llvm_register_pair` `.cfi_llvm_vector_registers` `.cfi_llvm_vector_offset` `.cfi_llvm_vector_register_mask` (registers and expressions), the SEH directives `.seh_push2regs` `.seh_save_any_reg*` `.seh_save_zreg` `.seh_save_preg` `.seh_allocz` `.seh_save_regs*` `.seh_save_sp` `.seh_save_fregs` `.seh_save_lr` `.seh_stackalloc_w` `.seh_custom` (registers, register lists and expressions) | `parseBuildVersion`, `parseVersionMin`, `AArch64AsmParser::parseDirectiveLOH`, the `parseDirectiveCFILLVM*` functions, the target `parseDirectiveSEH*` functions |

## Macro headers

`AsmParser::parseDirectiveMacro`. The name, then parameters separated by commas or blanks. A
parameter is a name, an optional `:req` or `:vararg` and an optional `=default`, as in GNU as. The
default is read by `parseMacroArgument`, so on Apple targets it runs to the next comma.

`AsmParser::expandMacro`. On Apple targets, in the body of a macro without parameters, `$0` to `$9`
are the arguments, `$n` is their count and `$$` is `$`.
