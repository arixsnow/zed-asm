# GNU as

How GNU as reads a source file, from the binutils head in `references/binutils/gas`. Each section
names the routines it is taken from. The targets are i386 and x86-64, AArch64 and AArch32, in every
build `configure.tgt` lists for them except a.out ([Directive arguments](#directive-arguments)).

## Input scrubbing

`app.c` `do_scrub_begin` and `do_scrub_chars`. The scrubber runs before parsing. It removes
comments, folds blanks and splits statements.

Character classes, from the `lex` table and each target's `tc-*.c`:

| Class                  | Characters                                                                           |
| ---------------------- | ------------------------------------------------------------------------------------ |
| symbol character       | letters, digits, `_`, `.`, `$`, bytes 128 to 255, and the target's `tc_symbol_chars` |
| blank                  | space, tab, CR                                                                       |
| statement separator    | the target's `line_separator_chars`                                                  |
| comment character      | the target's `comment_chars`                                                         |
| line comment character | the target's `line_comment_chars`                                                    |
| string quote           | `"`                                                                                  |
| character quote        | `'`                                                                                  |

| Target  | `comment_chars` | `line_comment_chars` | `line_separator_chars` | `//` comments |
| ------- | --------------- | -------------------- | ---------------------- | ------------- |
| x86 ELF | `#`             | `#` `/`              | `;`                    | no            |
| AArch64 | none            | `#`                  | `;`                    | yes           |
| AArch32 | `@`             | `#`                  | `;`                    | yes           |

The x86 value of `comment_chars` is `#/` when GNU as is built for SVR4 (`SVR4_COMMENT_CHARS`), which
Linux builds are not.

Comments:

- A comment character starts a comment anywhere outside a string, unless a backslash stands right
  before it. The comment ends at the line end. On AArch32 ELF, after a `.symver` that starts a
  statement, `@` is an ordinary character up to the line end (`symver_state`), so
  `.symver f, f@@V_1` keeps its version.
- A line comment character starts a comment only at the start of a line, blanks before it
  allowed. Elsewhere it is an ordinary character, unless it is also a comment character.
- `#` in the first column, followed by optional blanks and a digit, is a line marker from cpp
  (`# 12 "file.c"`). It becomes `.linefile`.
- `/*` starts a comment that ends at `*/`, across lines. On x86, where `/` is a line comment
  character, `/*` still starts such a comment. Without a `*/` the comment runs to the end of the
  input, with a warning ("end of file in comment").
- `//` starts a comment to the line end on AArch64 and AArch32 (`DOUBLESLASH_LINE_COMMENTS`).

On AArch32 ELF, `@` is not a comment character in a `.symver` line.

There is no line join. A backslash before the line end is an ordinary character.

Blanks (`do_scrub_chars`, the states after the first word of a statement):

- Blanks at the start of a line are dropped. The blanks after the first word of a statement become
  one blank, which separates the word from its operands.
- In the operands, a blank survives only when the character before it is a symbol character or a
  closing string quote (state 9), and the character after it is a symbol character, `"`, `'` or
  `\` (state 10). Every other blank is dropped, so `a + b` becomes `a+b`, `(a) b` becomes `(a)b` and
  `b = 3` becomes `b=3`. A surviving blank becomes one space.
- So a blank before a comment, a line end or a statement separator is always dropped.

The targets' `tc_symbol_chars` are `*%-([` on x86 (`extra_symbol_chars`), `[]{}` on AArch32
(`arm_symbol_chars`, whose `#` is a line comment character and so no symbol character) and none on
AArch64.

## Statements

`read.c` `read_a_source_file`.

A line holds statements separated by statement separators. Each statement is one of these, tried
in order:

1. `name:` defines a label. `name` is a symbol name or a quoted name (`"a b":`). Another statement
   may follow on the same line, so `a: b: nop` defines two labels.
2. `name = expression` and `name == expression` assign a symbol. Blanks may stand before `=`.
3. A name that starts with `.` and is a pseudo-op is a directive. Its handler reads the rest.
4. Any other name is a macro call if a macro of that name exists, else an instruction.
5. A decimal number followed by `:` defines a local label (`1:`). A number followed by `$:` is a
   dollar label on targets with `LOCAL_LABELS_DOLLAR`.

A `.name` that is neither a pseudo-op nor a macro is an error.

## Names

`read.c` `lex_type`, `expr.c` `get_symbol_name`, and the target environment headers
(`config/te-*.h`, included through `as.h`).

- A name starts with a letter, `_`, `.`, `$` or a byte from 128 to 255, and continues with these
  and digits. The grammar keeps names to ASCII ([grammar.md](../grammar.md)).
- PE builds (`te-pe.h`, which `te-pep.h`, `te-wince-pe.h` and `te-pepaarch64.h` include: Cygwin,
  MinGW, Windows NT and Windows CE on i386, x86-64, AArch32 and AArch64) also start and continue a
  name with `@`, so `_f@8` is one name. On AArch32 `@` is the comment character, and the scrubber
  removes the comment first.
- Interix builds (`te-interix.h`, i386 only) continue a name with `@`, and start and continue one
  with `?`.
- `obj_elf_symver` reads the version name of `.symver` with `@` as a name character.
- `.` alone is the location (`operand`). `.startof.(name)` and `.sizeof.(name)` are operators.
- `"..."` is a quoted name. It holds any character up to its closing quote. `\"` and `\\` stand for
  the character, and any other backslash is kept, with a warning. Quoted parts that only a blank
  separates join, so `"a" "b"` is the name `ab`.

## Numbers

`expr.c` `operand` and `integer_constant`. A number in an expression has one of these forms. None
of the three targets sets `NUMBERS_WITH_SUFFIX`, so suffix forms such as `0ffh` are not read.

| Form                   | Text                                                                                                                        | Example                    |
| ---------------------- | --------------------------------------------------------------------------------------------------------------------------- | -------------------------- |
| decimal                | `1` to `9`, then digits                                                                                                     | `12`                       |
| octal                  | `0`, then digits `0` to `7`. A `0` followed by `8` or `9` is `0` and junk                                                   | `017`, `0`                 |
| hex                    | `0x` or `0X`, then hex digits, possibly none (`0x` is 0)                                                                    | `0x1f`                     |
| hex bignum             | `0x`, then four groups of up to 8 hex digits separated by `_`                                                               | `0x0_0_12345678_9abcdef0`  |
| binary                 | `0b` or `0B`, then binary digits, the first right after the `b`                                                             | `0b101`                    |
| integer suffix         | after any integer: `U`, then `L` or `LL`, then `U` if none came before, in any case. The value ignores it                   | `1u`, `0x1ULL`, `1LLU`     |
| local label reference  | a decimal number or `0`, then `b` or `f`, with no suffix                                                                    | `1b`, `0f`, `12f`          |
| dollar label reference | a decimal number, then `$`, on AArch64 and AArch32 builds whose environment includes `te-generic.h` (`LOCAL_LABELS_DOLLAR`) | `1$`                       |
| float                  | `0`, a float letter, then a float body                                                                                      | `0f1.5`, `0d-2e3`, `0dnan` |

The float letters:

- `d`, `D`, `F`, `r`, `e`, `E`, `g` and `G` on every target (`operand` names them).
- `f`, unless the text reads as a local label reference: `atof_generic` reads nothing or only a
  sign after it, or stops before `f` or `b`. So `0f` and `0f+` are references, and `0f1.5` and
  `0f-1` floats.
- The letters of the target's `FLT_CHARS` that no other case takes: `h`, `H` and `B` on x86, and
  `R`, `s`, `S`, `p`, `P`, `h` and `H` on AArch64 and AArch32. On x86 `0B` is a float only when no
  `0` or `1` follows. `b` is never a float letter, and `x` and `X` always start hex.

The float body is read by `atof-generic.c` `atof_generic`, with `EXP_CHARS` `eE` on every target:
an optional sign, then `nan`, `snan`, `qnan`, `inf` or `infinity` in any case, or digits, an
optional `.` and digits, and an optional exponent of `e` or `E`, a sign and digits. Every part may
be empty, so `0d` and `0e+` are 0.

In an expression GNU as reads no float without the `0` and letter. `1.5` is `1` and junk.

### Float directive values

`read.c` `float_cons` and `parse_one_float`. Each value of a floats-form directive (`.float`,
`.double`, `.single`, `.tfloat`, `.dc.s`, `.dc.d` and the others) is:

1. an optional `0` and any letter, which `parse_one_float` skips, then
2. `:` and hex digits with `_` anywhere among them, the exact bits (`hex_float`), or
3. a float body as above, read by the target's `md_atof` (`ieee_md_atof` on x86 and AArch64,
   `atof_ieee` on AArch32, both through `atof_generic`).

So `.double 0x1.5` is 1.5, and `.float :3f80_0000` is 1.0. No expression is read: `.double 1+2`
is an error.

## Strings

`read.c` `next_char_of_string`, used by `demand_copy_C_string` and `stringer`, and `app.c` states 5
and 6.

`"..."` runs to its closing quote. The scrubber copies a line end inside a string, and the reader
warns ("unterminated string; newline inserted") and goes on, so a string may span lines.
`TC_STRING_ESCAPES` is 1 on every target:

| Escape                        | Value                                       |
| ----------------------------- | ------------------------------------------- |
| `\b` `\f` `\n` `\r` `\t` `\v` | the control character                       |
| `\\` `\"`                     | the character                               |
| `\` and 1 to 3 octal digits   | the byte                                    |
| `\x` or `\X`, then hex digits | the low byte of the value, 0 with no digits |
| `\` and a line end            | a line feed (the scrubber writes `\n`)      |
| `\` and any other character   | the character                               |

## Character constants

`app.c` `do_scrub_chars` (`LEX_IS_ONECHAR_QUOTE`) and `process_escape`, and `expr.c` `operand`.

- `'` and one character is the character's value. The scrubber writes it as a decimal number, so
  the expression reader sees `97` for `'a`.
- `'\` and a character takes `process_escape`: `b`, `f`, `n`, `r` and `t` give the control
  character, and any other character itself, so `'\0` is 48 and `'\'` is 39.
- A closing `'` after the character is optional, and the scrubber drops it.
- A line end right after `'` is the character, 10, so the statement goes on with the next line.
- Without scrubbing (`#NO_APP`), `operand` takes the next character, with no escape.

## Macro call arguments

`macro.c` `macro_expand` and `get_any_string`. They read the scrubbed line, so only the blanks that
survive scrubbing can separate arguments.

- Arguments are separated by a comma, by a surviving blank, or by both.
- `name=value` sets the parameter `name`. Positional arguments may not follow it.
- An argument that starts with `"` is a string, to its closing quote.
- Any other argument runs to a comma, or to a blank outside `( )` and `[ ]`. A comma ends it even
  inside brackets, so `m (a, b)` has the arguments `(a` and `b)`. Quotes inside it copy everything
  to the closing quote.
- A `:vararg` parameter takes the rest of the line.

With `.altmacro`:

- `%expression` passes the value of the expression.
- `<text>` passes the text, with `<` and `>` nesting and `!` escaping the next character.
- `'text'` is a string like `"text"`.
- `&` after a parameter name is dropped.

## Expressions

`expr.c` `expr`, `operand` and `operatorf`, from the lowest precedence to the highest:

| Rank | Operators                                         |
| ---- | ------------------------------------------------- |
| 2    | `\|\|`                                            |
| 3    | `&&`                                              |
| 4    | `==` `!=` `<>` `<` `<=` `>` `>=`                  |
| 5    | `+` `-`                                           |
| 7    | `\|` `&` `^` `!` (`!` between operands is or-not) |
| 8    | `*` `/` `%` `<<` `>>`                             |
| 9    | unary `-` `~` `!`                                 |

Operands are names, numbers, character constants (`'c`), `.` (the location), and parenthesized
expressions.

## x86 operands

`config/tc-i386.c` `parse_operands` splits the operands at commas outside strings, and in AT&T
mode also outside parentheses.
Each operand is then read in the current syntax mode. `.intel_syntax` and `.att_syntax` switch the
mode, and `prefix` or `noprefix` after them sets whether registers need `%`.

AT&T, `config/tc-i386.c` `i386_att_operand`:

| Form                     | Rule                                                                                                                                                                                               |
| ------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `*operand`               | absolute jump or call target, only for jump instructions                                                                                                                                           |
| `%reg`                   | a register. Decorators in braces may follow (`%zmm1{%k1}{z}`)                                                                                                                                      |
| `%seg:memory`            | a segment register, `:` and a memory operand                                                                                                                                                       |
| `$expression`            | an immediate                                                                                                                                                                                       |
| `{rn-sae}`, `{sae}`      | a rounding or suppress-all-exceptions operand                                                                                                                                                      |
| `disp(base,index,scale)` | a memory operand. The `(` that matches the final `)` must be followed by `,` or a register. Otherwise the whole operand is a displacement expression. Each part is optional. Decorators may follow |
| expression               | a memory operand with only a displacement                                                                                                                                                          |

Intel, `config/tc-i386-intel.c` `i386_intel_operand`:

- The operand is one expression. `[` and `]` are an operator that adds the bracketed part, so
  `8[rbp]`, `[rbx][rcx*4]` and `[rbx+8]` read.
- The operator words are `and`, `or`, `xor`, `not`, `shl`, `shr`, `mod`, `eq`, `ne`, `lt`,
  `le`, `gt`, `ge`, `offset` and `short`. The size words followed by `ptr` (`dword ptr`), and
  `near` and `far` with or without `ptr`, set the operand size.
- `segment:expression` overrides the segment.
- Decorators in braces may follow the operand.

## AArch64 operands

`config/tc-aarch64.c` `parse_operands`, with the helpers named below.

| Form              | Rule                                                                                                                                                                |
| ----------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| register          | `parse_reg`, `parse_typed_reg`. Vector registers take a shape (`v0.4s`, `z0.d`) and an element index (`v0.s[1]`)                                                    |
| predicate         | `p0/z`, `p0/m` (`parse_predication_for_operand`)                                                                                                                    |
| ZA tile and slice | `za0h.s[w12, 0]`, with an offset range `0:3` (`parse_sme_za_index`)                                                                                                 |
| register list     | `{v0.4s, v1.4s}` or `{v0.4s-v3.4s}`, one to four registers, optionally indexed (`parse_vector_reg_list`)                                                            |
| immediate         | an expression, with an optional `#`                                                                                                                                 |
| relocation        | `:name:expression` or `#:name:expression` (`parse_shifter_operand_reloc`)                                                                                           |
| shift or extend   | `lsl #2`, `sxtw`, `mul vl` after a comma (`parse_shift`)                                                                                                            |
| address           | `[base]`, `[base, offset]`, `[base, #imm]!`, `[base], #imm`, `[base], Xm`, an offset register with a shift or extend, `[base, #imm, mul vl]` (`parse_address_main`) |
| literal           | `=expression` for literal loads, or a label                                                                                                                         |
| named operand     | system registers, barrier options, prefetch operations, hints (`parse_sys_reg`, `parse_barrier`, `parse_pldop`, `parse_hint_opt`)                                   |

## AArch32 operands

`config/tc-arm.c` `parse_operands`, with the helpers named below.

| Form            | Rule                                                                                                                                                     |
| --------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------- |
| immediate       | `#` or `$` and an expression. In unified syntax the prefix is optional (`my_get_expression`)                                                             |
| register list   | `{r0-r3, lr}`, then an optional `^` (`parse_reg_list`). VFP and NEON lists `{d0-d3}`, `{d0[], d1[]}` (`parse_vfp_reg_list`, `parse_neon_el_struct_list`) |
| writeback       | `!` after a base register (`ldm r0!, {r1}`) or after an address                                                                                          |
| address         | `[rn]`, `[rn, #imm]`, `[rn, rm, lsl #2]`, `[rn], #imm`, `[rn, #imm]!`, `[rn :128]` alignment (`parse_address_main`, `parse_neon_alignment`)              |
| shift           | `lsl #n`, `lsr`, `asr`, `ror`, `asl` with `#n` or a register, and `rrx` (`parse_shift`)                                                                  |
| scalar          | `d0[1]` (`parse_scalar`)                                                                                                                                 |
| relocation      | `:lower16:sym`, `:upper16:sym`, group relocations `#:pc_g0:sym`                                                                                          |
| literal         | `=expression`                                                                                                                                            |
| status register | `apsr_nzcvq`, `cpsr_fc`, `spsr` (`parse_psr`)                                                                                                            |
| named operand   | conditions, barrier options (`parse_cond`, `parse_barrier`)                                                                                              |

## Directive arguments

`read.c` `read_a_source_file` looks a directive up in the pseudo-op tables and calls its handler,
which reads the arguments. The tables are `read.c` `potable`, the target's `md_pseudo_table`
(`tc-i386.c`, `tc-aarch64.c`, `tc-arm.c`), `dw2gencfi.c` `cfi_pseudo_table` and the object
format's table. i386 is built for ELF, a.out, COFF and Mach-O, AArch64 and AArch32 for ELF and COFF
(`configure.tgt`). The languages read every build except a.out: GNU as builds i386 a.out only for
`i386-*-bsd*` and `i386-*-msdos*`, which no maintained system uses, and `obj-aout.c` maps `.size`
`.def` `.dim` `.endef` `.scl` `.tag` `.val` and `.version` to `s_ignore`, which would make them
text. Entries under a preprocessor condition exist only in the configurations that
define it, and `scfidw2gen.c` `scfi_pseudo_table` replaces the CFI table only with `--scfi`.

A directive is not available in a build when its handler only reports that, and such a build adds
no form:

- The compiled handler is an `as_bad` and an `ignore_rest_of_line`. `tc-arm.h` defines
  `TARGET_USE_CFIPOP` only for ELF, so AArch32 COFF builds compile the second `cfi_pseudo_table`
  of `dw2gencfi.c`, where every `.cfi_*` is `dot_cfi_dummy`. `dot_cfi_inline_lsda`,
  `dot_cfi_fde_data` and `dot_cfi_personality_id` are such stubs unless `SUPPORT_COMPACT_EH`,
  which needs `tc_cfi_reloc_for_encoding` (`dw2gencfi.h`). Only MIPS defines it, so
  `.cfi_inline_lsda`, `.cfi_fde_data` and `.cfi_personality_id` are errors on x86, AArch64 and
  AArch32.
- The SEH target check fails. `obj-coff-seh.c` `verify_context_and_target` warns that the directive
  is ignored for this target and skips the line when `seh_get_target_kind` gives another kind.
  i386 gives the x64 kind for x86-64 output (`.seh_pushreg` `.seh_pushframe` `.seh_savereg`
  `.seh_savexmm` `.seh_setframe` `.seh_stackalloc` `.seh_handlerdata`), AArch32 the arm kind
  (`.seh_32` `.seh_no32` `.seh_eh`).
- The handler works only with a command-line option, and the languages read the default
  configuration. AArch32 `.asmfunc` `.endasmfunc` `.ref` need `-mccs` (`codecomposer_syntax` is
  false by default), and without it `s_ccs_def` reads `.def` as COFF does or, on ELF, errors.

After the handler returns, the statement loop goes on at the first character the handler did not
read. A handler that reads nothing and does not call `demand_empty_rest_of_line` leaves the rest of
the line to the loop, which reads it as the next statement (`.eject nop` assembles `nop`). After
`.end` the loop stops, and the rest of the file is not read.

The readers: `demand_empty_rest_of_line` makes any text left an error. `ignore_rest_of_line` skips
it. `expression` and `get_absolute_expression` read an expression, and nothing reads as a missing
expression. `read_symbol_name` and `get_symbol_name` read a name or a quoted name.
`demand_copy_string` reads a `"..."` string. `get_mri_string` reads `'...'` with `''` for a quote,
or text to a terminator.

Each handler reads one of these forms:

| Form                    | Rule                                                                                                        | Directives                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              | Handlers                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         |
| ----------------------- | ----------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| none                    | nothing, then the statement end                                                                             | `.abort` `.altmacro` `.noaltmacro` `.arm` `.thumb` `.thumb_func` `.force_thumb` `.bundle_lock` `.bundle_unlock` `.cantunwind` `.cfi_b_key_frame` `.cfi_endproc` `.cfi_mte_tagged_frame` `.else` `.elsec` `.endif` `.endc` `.endef` `.endm` `.endr` `.err` `.even` `.exitm` `.mexit` `.fnend` `.fnstart` `.handlerdata` `.pacspval`, AArch32 `.ltorg` `.pool` `.subsections_via_symbols`, Mach-O `.text` `.data` `.bss`                                                                                                                                                                                                                  | `s_abort` (fatal at once), `s_altmacro`, `s_arm`, `s_thumb`, `s_thumb_func`, `s_force_thumb`, `s_bundle_lock`, `s_bundle_unlock`, `s_arm_unwind_cantunwind`, `s_aarch64_cfi_b_key_frame`, `dot_cfi_endproc`, `s_aarch64_mte_tagged_frame`, `s_else`, `s_endif`, `obj_coff_endef`, `s_bad_end`, `s_err`, `s_even`, `s_mexit`, `s_arm_unwind_fnend`, `s_arm_unwind_fnstart`, `s_arm_unwind_handlerdata`, `s_arm_unwind_pacspval`, `tc-arm.c` `s_ltorg`, `obj_mach_o_fileprop`, `obj_mach_o_base_section`                                                                                                                                                                           |
| rest                    | nothing, and the rest of the line is the next statement                                                     | `.list` `.nolist` `.eject` `.page` `.nopage`, ELF and COFF `.previous` `.popsection`, `.code16` `.code32` `.code64` `.code16gcc` `.intel_mnemonic` `.att_mnemonic` `.allow_index_reg` `.disallow_index_reg`, AArch64 `.ltorg` `.pool`, `.seh_code`, the Mach-O section switches (`.const`, `.cstring`, `.literal4`, `.objc_class`, `.debug_info`, `.lazy_symbol_pointer` and the others)                                                                                                                                                                                                                                                | `listing_list`, `listing_eject`, `listing_nopage`, `obj_elf_previous`, `obj_elf_popsection`, `obj_coff_previous`, `obj_coff_popsection`, `set_code_flag`, `set_16bit_gcc_code_flag`, `set_intel_mnemonic`, `set_allow_index_reg`, `tc-aarch64.c` `s_ltorg`, `obj_coff_seh_code`, `obj_mach_o_known_section`, `obj_mach_o_objc_section`, `obj_mach_o_debug_section`, `obj_mach_o_opt_tgt_section`                                                                                                                                                                                                                                                                                 |
| end                     | the rest of the file is not read                                                                            | `.end`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  | `s_end`, `read_a_source_file`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| expressions             | expressions separated by commas; some handlers read a fixed number, some allow none                         | data (`.byte` `.short` `.long` `.quad` `.octa` `.dc.*` `.xword` `.dword` `.slong` `.rva`), `.space` `.skip` `.zero` `.ds.*` `.dcb.*` `.fill` `.org` `.nops` `.sleb128` `.uleb128` `.inst` `.inst.n` `.inst.w` `.if` `.ifeq` `.ifne` `.iflt` `.ifle` `.ifgt` `.ifge` `.elseif` `.errif` `.warnif` `.fail` `.mri` `.code` `.rel31` `.tlsdesccall` `.tlsdescadd` `.tlsdescldr` `.tlsdescseq` `.secrel32` `.secidx` `.personalityindex` `.unwind_raw` `.cfi_personality` `.cfi_lsda` `.loc_mark_labels` `.bundle_align_mode` `.cv_scomp` `.cv_ucomp`, COFF and a.out `.line` `.ln` `.scl` `.size` `.type` `.dim`, ELF `.line` `.subsection` | `cons`, `signed_cons`, `s_aarch64_cons`, `s_arm_elf_cons`, `s_rva`, `s_space`, `s_fill`, `s_org`, `s_nops`, `s_leb128`, `s_aarch64_inst`, `s_arm_elf_inst`, `s_if`, `s_elseif`, `s_errwarn_if`, `s_fail`, `s_mri`, `s_code`, `s_arm_rel31`, `s_tlsdesc*`, `s_arm_tls_descseq`, `s_secrel`, `s_secidx`, `pe_directive_secrel`, `pe_directive_secidx`, `s_arm_unwind_personalityindex`, `s_arm_unwind_raw`, `dot_cfi_personality`, `dot_cfi_lsda`, `dwarf2_directive_loc_mark_labels`, `s_bundle_align_mode`, `s_cv_comp`, `obj_coff_line`, `obj_coff_ln`, `obj_coff_scl`, `obj_coff_size`, `obj_coff_type`, `obj_coff_dim`, `obj_aout_line`, `obj_elf_line`, `obj_elf_subsection` |
| optional expressions    | none, one or more expressions, every one may be empty                                                       | `.align` `.balign` `.balignw` `.balignl` `.p2align` `.p2alignw` `.p2alignl` (`4,,15`), `.text` `.data` `.bss` (a subsection), `.struct` `.offset` `.nop` `.psize` `.llen` `.plen`                                                                                                                                                                                                                                                                                                                                                                                                                                                       | `s_align`, `s_text`, `s_data`, `obj_elf_text`, `obj_elf_data`, `obj_elf_bss`, `s_bss`, `s_struct`, `s_nop`, `listing_psize`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      |
| floats                  | float constants separated by commas, possibly none                                                          | `.float` `.single` `.double` `.ffloat` `.dfloat` `.tfloat` `.hfloat` `.bfloat16` `.float16` `.extend` `.ldouble` `.packed` `.dc.s` `.dc.d` `.dc.x`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      | `float_cons`, `s_arm_float_cons`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 |
| names                   | names separated by commas, a trailing comma allowed where the handler checks for the statement end after it | `.globl` `.global` `.xdef` `.local` `.weak` `.hidden` `.internal` `.protected` `.ifdef` `.ifndef` `.ifnotdef` `.purgem` (also none) `.weakref` (two) `.vtable_inherit` (two) `.unreq` `.variant_pcs` `.personality` `.cfi_label` `.cfi_sections` `.attach_to_group` `.indirect_symbol` `.def` `.sdef` `.tag`, Mach-O `.reference` `.lazy_reference` `.weak_reference` `.weak_definition` `.private_extern` `.no_dead_strip`                                                                                                                                                                                                             | `s_globl`, `obj_elf_local`, `obj_elf_weak`, `obj_elf_visibility`, `obj_coff_weak`, `obj_aout_weak`, `s_ifdef`, `s_purgem`, `s_weakref`, `obj_elf_vtable_inherit`, `s_unreq`, `s_variant_pcs`, `s_arm_unwind_personality`, `dot_cfi_label`, `dot_cfi_sections`, `obj_elf_attach_to_group`, `obj_mach_o_indirect_symbol`, `obj_coff_def`, `obj_coff_tag`, `s_ccs_def`, `obj_mach_o_sym_qual`                                                                                                                                                                                                                                                                                       |
| name and expressions    | a name, a comma, then expressions; `s_comm_internal` makes the comma after the name optional                | `.set` `.equ` `.equiv` `.eqv` `.lsym` `.thumb_set` `.desc` `.vtable_entry` ELF `.size`; `.comm` `.common` `.lcomm` `.tls_common` `.largecomm` `.xcom` (name, size, then an alignment)                                                                                                                                                                                                                                                                                                                                                                                                                                                   | `s_set`, `s_lsym`, `s_thumb_set`, `s_desc`, `obj_elf_vtable_entry`, `obj_elf_size`, `s_comm_internal` with `elf_common_parse`, `s_lcomm_internal`, `obj_coff_comm`, `obj_mach_o_comm`, `pe_lcomm`, `handle_large_common`                                                                                                                                                                                                                                                                                                                                                                                                                                                         |
| strings                 | `"..."` strings, juxtaposed or separated by commas, `<nn>` for a byte; possibly none                        | `.ascii` `.asciz` `.string` `.string8` `.string16` `.string32` `.string64` `.ident` `.base64`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           | `stringer`, `obj_elf_ident`, `obj_coff_ident`, `s_base64`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| one string              | one `"..."` string                                                                                          | `.include` `.print` `.version`, `.file` without a number; `.error` `.warning` take one or none; `.ifeqs` `.ifnes` take two separated by a comma                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         | `s_include`, `s_print`, `obj_elf_version`, `s_file`, `s_errwarn`, `s_ifeqs`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      |
| strings and expressions | a string, then expressions, separated by commas                                                             | `.incbin "file", skip, count`, `.stabs "s", type, other, desc, value`, `.stabn` `.stabd` (no string), `.xstabs "section", "s", ...`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     | `s_incbin`, `s_stab_generic`, `s_xstab`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          |
| text                    | the rest of the statement, read as raw text                                                                 | `.ifb` `.ifnb`, `.extern` `.debug` `.format` `.lflags` `.name` `.noformat` `.optim` `.spc` `.xref` `.noopt`, AArch64 and AArch32 `.arch` `.cpu` `.arch_extension`, AArch32 `.fpu` `.object_arch`, the a.out COFF debug directives `.def` `.dim` `.endef` `.scl` `.tag` `.val`                                                                                                                                                                                                                                                                                                                                                           | `s_ifb`, `s_ignore`, `s_noopt`, `s_aarch64_arch`, `s_aarch64_cpu`, `s_aarch64_arch_extension`, `s_arm_arch`, `s_arm_cpu`, `s_arm_arch_extension`, `s_arm_fpu`, `s_arm_object_arch`, `obj-aout.c` table                                                                                                                                                                                                                                                                                                                                                                                                                                                                           |
| word                    | one name from a fixed set, then the statement end                                                           | `.syntax unified` `.intel_syntax noprefix` `.att_syntax prefix` `.sse_check warning` `.operand_check error` `.linkonce discard` `.cfi_startproc simple` `.float16_format ieee` (the last ignores what follows)                                                                                                                                                                                                                                                                                                                                                                                                                          | `s_syntax`, `set_intel_syntax`, `set_check`, `s_linkonce`, `dot_cfi_startproc`, `set_fp16_format`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                |
| words                   | values separated by blanks, some named                                                                      | `.file 1 "dir" "name" md5 0x...`, `.loc 1 2 3 is_stmt 0 discriminator 1 view .LVU1`, `.linefile 12 "file.c" 1`, COFF `.loc`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             | `dwarf2_directive_file`, `dwarf2_directive_loc`, `s_linefile`, `obj_coff_loc`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| block                   | a block header, see the macro sections                                                                      | `.macro` `.rept` `.rep` `.irp` `.irpc` `.irep` `.irepc`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 | `s_macro`, `s_rept`, `s_irp`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     |

Directives with their own syntax:

| Directive                                                                 | Syntax                                                                                                                                                                                                                                                                                                                         | Handler                                                                             |
| ------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ----------------------------------------------------------------------------------- |
| ELF `.section`, `.pushsection`                                            | a name, then optionally `, "flags"` with `, @type` (`%type`, `"type"`, `@N`), entry size, linked-to section, group name and `comdat`, info number, `unique, id`; or `, #word, #word` (`#alloc` `#write` `#execinstr`). `.pushsection` may take a subsection number first. The name is a string or the text to a blank or comma | `obj_elf_section`, `obj_elf_section_name`                                           |
| COFF `.section`                                                           | a name, then optionally `, "flags"` or `, expression`                                                                                                                                                                                                                                                                          | `obj_coff_section`                                                                  |
| Mach-O `.section`, `.zerofill`                                            | segment, section, then type, `attr+attr` and stub size; `.zerofill` a name, size and alignment after them                                                                                                                                                                                                                      | `obj_mach_o_section`, `obj_mach_o_zerofill`                                         |
| ELF `.type`                                                               | a name, an optional comma, then a type with an optional `#`, `@`, `%` or `"` before it: `function` `object` `tls_object` `notype` `common` `gnu_indirect_function` `gnu_unique_object`, a number or `STT_` name                                                                                                                | `obj_elf_type`                                                                      |
| a.out `.type`                                                             | a name and an optional `, @type`, the rest ignored                                                                                                                                                                                                                                                                             | `obj_aout_type`                                                                     |
| `.symver`                                                                 | a name, a comma, a versioned name (`name@V`, `@@`, `@@@`), then optionally `, local`, `, hidden` or `, remove`                                                                                                                                                                                                                 | `obj_elf_symver`                                                                    |
| `.cfi_*`                                                                  | registers (a register name or a number) and expressions separated by commas, per directive; `.cfi_escape` items may be `data2 (expr)` and the like                                                                                                                                                                             | `dot_cfi`, `dot_cfi_escape`, `dot_cfi_val_encoded_addr`                             |
| `.seh_*`                                                                  | registers (x86 `%rbp` or `rbp`, any case), names and expressions separated by commas                                                                                                                                                                                                                                           | `obj-coff-seh.c`, `obj-coff-seh-aarch64.c`                                          |
| `.gnu_attribute`, `.eabi_attribute`, `.aeabi_attribute`, subsection forms | a tag (a name such as `Tag_CPU_name` or a number), a comma, a value (an integer or a string)                                                                                                                                                                                                                                   | `obj_attr_process_attribute`, `obj_attr_process_subsection`                         |
| AArch32 `.save` `.vsave` `.setfp` `.pad` `.movsp`                         | a register list (`{r4, lr}`, `{d8-d15}`), registers and `#` immediates                                                                                                                                                                                                                                                         | `s_arm_unwind_save`, `s_arm_unwind_setfp`, `s_arm_unwind_pad`, `s_arm_unwind_movsp` |
| `.req`, `.dn`, `.qn`                                                      | `name .req register`, read when the statement starts, not by the handler                                                                                                                                                                                                                                                       | `create_register_alias`, `create_neon_reg_alias`                                    |
| x86 `.arch`                                                               | an architecture or `.extension` (`push`, `pop`, `default`), then optionally `, jumps` or `, nojumps`                                                                                                                                                                                                                           | `set_cpu_arch`                                                                      |
| x86 `.insn`                                                               | an encoding (`VEX.L0.0F.W0`, `EVEX...`, `XOP...` or an opcode prefix list), an opcode, then operands                                                                                                                                                                                                                           | `s_insn`                                                                            |
| `.ifc`, `.ifnc`                                                           | text to the comma, a comma, text to the statement end; either may be `'...'`                                                                                                                                                                                                                                                   | `s_ifc`, `get_mri_string`                                                           |
| `.title`, `.sbttl`, `.ttl`                                                | a string, or the text to the statement end                                                                                                                                                                                                                                                                                     | `listing_title`                                                                     |
| `.reloc`                                                                  | an offset, a comma, a relocation name (`BFD_RELOC_x` or the target's), then optionally a comma and an expression                                                                                                                                                                                                               | `s_reloc`                                                                           |
| `.func`, `.endfunc`                                                       | `.func name[, label]`; `.endfunc` takes nothing                                                                                                                                                                                                                                                                                | `do_s_func`                                                                         |
| COFF `.bss`                                                               | nothing, or a name, a size and an alignment                                                                                                                                                                                                                                                                                    | `obj_coff_bss`                                                                      |
| `.dcb.s`, `.dcb.d`, `.dcb.x`                                              | a count, then optionally a comma and a float                                                                                                                                                                                                                                                                                   | `s_float_space`                                                                     |

A section name is a string, or the characters up to a blank, a comma or the statement end
(`obj_elf_section_name`).

## Macro headers

`macro.c` `define_macro` and `do_formals`.

```asm
.macro name first, second=1, third:req, rest:vararg
```

- `do_formals` reads the scrubbed line: the name, then parameters separated by commas or by
  surviving blanks.
- A parameter is a name, then an optional `:req` or `:vararg`, then an optional `=default`. The
  default is read like a call argument (`get_any_string`): a string, or a run to a comma or a
  surviving blank.
- Inside the body, `\name` refers to a parameter and `\@` to the expansion count. `.endm` ends
  the body.
