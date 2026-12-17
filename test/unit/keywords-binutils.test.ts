// SPDX-License-Identifier: MIT

import { test } from 'bun:test';
import assert from 'node:assert/strict';

import {
    aarch64PredicateQualifiers,
    aarch64Relocations,
    aarch64Shifts,
    aarch64Signature,
    armRelocations,
    armShifts,
    armSignature,
    armSuffixRelocations,
    configureDefines,
    extraUnits,
    gasBuilds,
    globMatches,
    machoSectionTypes,
    onlyRejects,
    passesTargetCheck,
    pseudoOps,
    scrubberBase,
    scrubberSymbols,
    shellCaseArms,
    targetKinds,
    unescapeC,
    x86AtSpecifiers,
    x86Decorators,
    x86DefaultFlags,
    x86EncodingSuffixes,
    x86IntelWords,
    x86PrefixNames,
    x86Registers,
    x86SyntaxWords,
} from '../../scripts/lib/keywords/binutils.ts';
import { assertThrowsIncluding } from '../lib/assert.ts';
import { sourceTree, testReaders } from '../lib/keyword-sources.ts';

const LOWER = ['binutils:no-mixed-case', 'binutils:no-upper-case'];
const TC_I386 = 'gas/config/tc-i386.c';
const TC_I386_INTEL = 'gas/config/tc-i386-intel.c';
const TC_AARCH64 = 'gas/config/tc-aarch64.c';
const TC_ARM = 'gas/config/tc-arm.c';
const MACH_O = 'bfd/mach-o.c';
const AARCH64_H = 'include/opcode/aarch64.h';
const AARCH64_OPC = 'opcodes/aarch64-opc.c';
const REGISTERS = 'opcodes/i386-reg.tbl';

const FLAG_CHECK = `
check_Scc_OszcOperations (const char *l)
{
  if (dot_insn ())
    {
      if (strncasecmp (suffix_string, "scc", 3) == 0)
        return true;
    }
  if (strncasecmp (suffix_string, "dfv", 3) == 0)
    {
      suffix_string += 3;
      if (*suffix_string == '=')
        suffix_string++;
    }
  if (strncasecmp (suffix_string, "of", 2) == 0)
    return true;
  if (strncasecmp (suffix_string, "CF", 2) == 0)
    return true;
}
`;

const VECTOR_OPERATIONS = `
static const struct RC_name RC_NamesTable[] =
{
  {  rne, STRING_COMMA_LEN ("rn-sae") },
  {  saeonly, STRING_COMMA_LEN ("sae") },
};

check_VecOperations (char *op_string)
{
  if (startswith (op_string, "1to"))
    {
      unsigned int bcst_type;

      if (op_string[3] == '8')
        bcst_type = 8;
      else if (op_string[3] == '1')
        bcst_type = 16;
      else
        {
          as_bad (_("Unsupported broadcast"));
          return NULL;
        }
    }
  else if (*op_string == 'z')
    {
      if (!i.mask.reg)
        return NULL;
    }
}
`;

const INTEL_SOURCE = `
static const struct
{
  const char *name;
}
const i386_operators[] =
  {
    { "and", O_bit_and, 2 },
    { "not", O_bit_not, 1 },
    { NULL, O_illegal, 0 }
  };

static const struct
{
  const char *name;
}
const i386_types[] =
  {
#define I386_TYPE(t, n) { #t, O_##t##_ptr, { n, n, n } }
    I386_TYPE(byte, 1),
    I386_TYPE(word, 2),
#undef I386_TYPE
    { "near", O_near_ptr, { 0xff04, 2, 0xff08 } },
    { NULL, O_illegal, { 0, 0, 0 } }
  };

operatorT i386_operator (const char *name, unsigned int operands, char *pc)
{
  if (strcasecmp (pname, "ptr") == 0)
    return O_ptr;
  if (strcasecmp (pname, "bcst") == 0)
    return O_bcst;
}
`;

const SHIFT_KINDS = `
enum aarch64_modifier_kind
{
  AARCH64_MOD_NONE,
  AARCH64_MOD_LSL,
  AARCH64_MOD_UXTB,
  AARCH64_MOD_SXTX,
  AARCH64_MOD_MUL,
  AARCH64_MOD_MUL_VL,
};
`;

const SHIFT_NAMES = `
const struct aarch64_name_value_pair aarch64_operand_modifiers [] =
{
  {"none", 0x0},
  {"lsl", 0x0},
  {"uxtb", 0x0},
  {"sxtx", 0x7},
  {"mul", 0x0},
  {"mul vl", 0x0},
};

aarch64_extend_operator_p (enum aarch64_modifier_kind kind)
{
  return kind > AARCH64_MOD_LSL && kind <= AARCH64_MOD_SXTX;
}
`;

const ARM_SHIFT_SOURCE = `
static const struct asm_shift_name shift_names [] =
{
  { "asl", SHIFT_LSL },  { "ASL", SHIFT_LSL },
  { "rrx", SHIFT_RRX },  { "RRX", SHIFT_RRX },
  { "uxtw", SHIFT_UXTW }
};

parse_shift (char **str, int i, enum parse_shift_mode mode)
{
  shift_name = str_hash_find_n (arm_shift_hsh, *str, p - *str);
  if (shift != SHIFT_RRX)
    {
      skip_whitespace (p);
    }
}
`;

const MACH_O_SOURCE = `
static const bfd_mach_o_xlat_name bfd_mach_o_section_type_name[] =
{
  { "regular", BFD_MACH_O_S_REGULAR},
  { "4byte_literals", BFD_MACH_O_S_4BYTE_LITERALS},
  { NULL, 0}
};

bfd_mach_o_get_section_type_from_name (bfd *abfd, const char *name)
{
  if (strcmp (x->name, name) == 0)
    return x->val;
}
`;

const REGISTER_TABLE = `// A comment
al, Class=Reg|Instance=Accum|Byte, 0, 0, Dw2Inval, Dw2Inval
k1, Class=RegMask, 0, 1, 94, 119
flat, Class=SReg, 0, RegFlat, Dw2Inval, Dw2Inval
st, Class=RegFP|Instance=Accum|Tbyte, 0, 0, 11, 33
st(1), Class=RegFP|Tbyte, 0, 1, 12, 34
`;

const ENCODING_BRANCHES = `if (mnem_p - 2 == dot_p && dot_p[1] == 's')
    return 1;
  else if (mnem_p - 3 == dot_p
           && dot_p[1] == 'd'
           && dot_p[2] == '8')
    return 2;`;

const SYNTAX_BRANCHES = `if (strcmp (string, "prefix") == 0)
    ask_naked_reg = 1;
  else if (strcmp (string, "noprefix") == 0)
    ask_naked_reg = -1;`;

testReaders('binutils', [
    {
        name: 'x86EncodingSuffixes',
        read: x86EncodingSuffixes,
        files: { [TC_I386]: `parse_insn (void)\n{\n  ${ENCODING_BRANCHES}\n}\n` },
        expected: [['.d8', []], ['.s', []]],
        breakages: [
            {
                file: TC_I386,
                from: ENCODING_BRANCHES,
                to: 'return 0;',
                stops: 'parse_insn reads no suffix after a dot',
            },
            {
                file: TC_I386,
                from: 'mnem_p - 3 == dot_p',
                to: 'mnem_p - 4 == dot_p',
                stops: 'the suffix .d8 does not take 4 characters',
            },
        ],
    },
    {
        name: 'x86SyntaxWords',
        read: x86SyntaxWords,
        files: { [TC_I386]: `set_intel_syntax (int syntax_flag)\n{\n  ${SYNTAX_BRANCHES}\n}\n` },
        expected: [
            ['noprefix', ['binutils:naked:-1', ...LOWER]],
            ['prefix', ['binutils:naked:1', ...LOWER]],
        ],
        breakages: [
            {
                file: TC_I386,
                from: SYNTAX_BRANCHES,
                to: 'ask_naked_reg = 0;',
                stops: 'set_intel_syntax no longer compares a word as written',
            },
        ],
    },
    {
        name: 'x86DefaultFlags',
        read: x86DefaultFlags,
        files: { [TC_I386]: FLAG_CHECK },
        expected: [['cf', []], ['of', []]],
    },
    {
        name: 'x86IntelWords',
        read: x86IntelWords,
        files: { [TC_I386_INTEL]: INTEL_SOURCE },
        expected: [
            ['and', ['binutils:operator:O_bit_and:2']],
            ['bcst', ['binutils:ptr']],
            ['byte', ['binutils:type']],
            ['near', ['binutils:type']],
            ['not', ['binutils:operator:O_bit_not:1']],
            ['ptr', ['binutils:ptr']],
            ['word', ['binutils:type']],
        ],
        breakages: [
            {
                file: TC_I386_INTEL,
                from: '{ "and", O_bit_and, 2 },\n    { "not", O_bit_not, 1 },',
                to: '',
                stops: 'no binutils:operator: word',
            },
            {
                file: TC_I386_INTEL,
                from: 'I386_TYPE(byte, 1),\n    I386_TYPE(word, 2),\n#undef I386_TYPE\n' +
                    '    { "near", O_near_ptr, { 0xff04, 2, 0xff08 } },',
                to: '',
                stops: 'no binutils:type word',
            },
            {
                file: TC_I386_INTEL,
                from: 'if (strcasecmp (pname, "ptr") == 0)\n    return O_ptr;\n' +
                    '  if (strcasecmp (pname, "bcst") == 0)\n    return O_bcst;',
                to: '',
                stops: 'i386_operator reads no word after a size',
            },
        ],
    },
    {
        name: 'x86Decorators',
        read: x86Decorators,
        files: { [TC_I386]: `${VECTOR_OPERATIONS}${FLAG_CHECK}` },
        expected: [
            ['1to16', LOWER],
            ['1to8', LOWER],
            ['dfv', ['binutils:flags']],
            ['rn-sae', LOWER],
            ['sae', LOWER],
            ['z', LOWER],
        ],
        breakages: [
            {
                file: TC_I386,
                from:
                    '{  rne, STRING_COMMA_LEN ("rn-sae") },\n  {  saeonly, STRING_COMMA_LEN ("sae") },',
                to: '',
                stops: 'RC_NamesTable is empty',
            },
            {
                file: TC_I386,
                from: 'unsigned int bcst_type;',
                to: 'int other;',
                stops: 'check_VecOperations reads no broadcast',
            },
            {
                file: TC_I386,
                from:
                    "bcst_type = 8;\n      else if (op_string[3] == '1')\n        bcst_type = 16;",
                to: 'return NULL;',
                stops: 'the broadcast chain of check_VecOperations sets no count',
            },
            {
                file: TC_I386,
                from: 'if (!i.mask.reg)',
                to: 'if (other)',
                stops: 'check_VecOperations reads no zeroing-masking letter',
            },
            {
                file: TC_I386,
                from: 'if (dot_insn ())',
                to: 'if (other)',
                stops: 'check_Scc_OszcOperations has no .insn branch',
            },
            {
                file: TC_I386,
                from: "if (*suffix_string == '=')",
                to: 'if (other)',
                stops: "check_Scc_OszcOperations reads 0 words before '='",
            },
        ],
    },
    {
        name: 'aarch64Relocations',
        read: aarch64Relocations,
        files: {
            [TC_AARCH64]: `
static struct reloc_table_entry reloc_table[] =
{
  {"lo12", 0, 0, 0},
  {"got_lo12", 0, 0, 0},
};
static int f (void)
{
  if (strncasecmp (reloc_table[i].name, *str, length) == 0)
    return 1;
}
`,
        },
        expected: [['got_lo12', []], ['lo12', []]],
        breakages: [
            {
                file: TC_AARCH64,
                from: 'strncasecmp (reloc_table[i].name, *str, length) == 0',
                to: 'strcmp (reloc_table[i].name, *str) == 0',
                stops: 'find_reloc_table_entry no longer reads a name in any case',
            },
            {
                file: TC_AARCH64,
                from: '{"lo12", 0, 0, 0},\n  {"got_lo12", 0, 0, 0},',
                to: '',
                stops: 'reloc_table is empty',
            },
        ],
    },
    {
        name: 'armRelocations',
        read: armRelocations,
        files: {
            [TC_ARM]: `
static struct group_reloc_table_entry group_reloc_table[] =
  {
    { "alu", BFD_RELOC_ARM_ALU_PC_G0_NC },
  };
static int f (void)
{
  if (strncasecmp (group_reloc_table[i].name, *str, length) == 0)
    return 1;
}
parse_half (char **str)
{
  if (strncasecmp (p, ":lower16:", 9) == 0)
    return 1;
  if (strncasecmp (p, ":upper16:", 9) == 0)
    return 2;
}
`,
        },
        expected: [['alu', []], ['lower16', []], ['upper16', []]],
        breakages: [
            {
                file: TC_ARM,
                from: 'strncasecmp (group_reloc_table[i].name, *str, length) == 0',
                to: 'other',
                stops: 'find_group_reloc_table_entry no longer reads a name in any case',
            },
            {
                file: TC_ARM,
                from: 'if (strncasecmp (p, ":lower16:", 9) == 0)\n    return 1;\n' +
                    '  if (strncasecmp (p, ":upper16:", 9) == 0)\n    return 2;',
                to: '',
                stops: 'parse_half reads no relocation',
            },
        ],
    },
    {
        name: 'x86AtSpecifiers',
        read: x86AtSpecifiers,
        files: {
            [TC_I386]: `
static const struct
{
  const char *str;
  int len;
} gotrel[] =
{
#ifndef TE_PE
    { STRING_COMMA_LEN ("PLT"),      { BFD_RELOC_386_PLT32, 0 } },
#else
    { STRING_COMMA_LEN ("SECREL32"), { BFD_RELOC_32_SECREL, 0 } },
#endif
};
static char *lex_got (void)
{
  if (strncasecmp (cp + 1, gotrel[j].str, len) == 0)
    return 0;
}
`,
        },
        expected: [['plt', []], ['secrel32', []]],
        breakages: [
            {
                file: TC_I386,
                from: 'strncasecmp (cp + 1',
                to: 'strncmp (cp + 1',
                stops: 'lex_got no longer reads a specifier in any case',
            },
            {
                file: TC_I386,
                from: 'gotrel[] =',
                to: 'other[] =',
                stops: 'no gotrel table',
            },
        ],
    },
    {
        name: 'armSuffixRelocations',
        read: armSuffixRelocations,
        files: {
            [TC_ARM]: `
static struct reloc_entry reloc_names[] =
{
  { "got", BFD_RELOC_ARM_GOT32 }, { "GOT", BFD_RELOC_ARM_GOT32 },
  { "plt", BFD_RELOC_ARM_PLT32 },
};
static int f (void)
{
  str_hash_find_n (arm_reloc_hsh, p, q - p);
}
`,
        },
        expected: [['got', ['binutils:no-mixed-case']], ['plt', LOWER]],
        breakages: [
            {
                file: TC_ARM,
                from: 'str_hash_find_n (arm_reloc_hsh, p, q - p)',
                to: 'other (p)',
                stops: 'parse_reloc no longer looks a name up as written',
            },
            {
                file: TC_ARM,
                from: '{ "plt", BFD_RELOC_ARM_PLT32 }',
                to: '{ "Plt", BFD_RELOC_ARM_PLT32 }',
                stops: '"Plt" is spelled in mixed case',
            },
        ],
    },
    {
        name: 'machoSectionTypes',
        read: machoSectionTypes,
        files: { [MACH_O]: MACH_O_SOURCE },
        expected: [['4byte_literals', LOWER], ['regular', LOWER]],
        breakages: [
            {
                file: MACH_O,
                from: 'strcmp (x->name, name) == 0',
                to: 'strcasecmp (x->name, name) == 0',
                stops: 'section types are no longer looked up as written',
            },
        ],
    },
    {
        name: 'aarch64Shifts',
        read: aarch64Shifts,
        files: {
            [AARCH64_H]: SHIFT_KINDS,
            [AARCH64_OPC]: SHIFT_NAMES,
            [TC_AARCH64]: 'checked_hash_insert (aarch64_shift_hsh, get_upper_str (name), x);\n',
        },
        expected: [
            ['lsl', ['binutils:no-mixed-case', 'binutils:shift']],
            ['mul', ['binutils:no-mixed-case', 'binutils:shift']],
            ['sxtx', ['binutils:extend', 'binutils:no-mixed-case']],
            ['uxtb', ['binutils:extend', 'binutils:no-mixed-case']],
        ],
        breakages: [
            {
                file: AARCH64_H,
                from: '  AARCH64_MOD_MUL_VL,\n',
                to: '',
                stops: 'the modifier kinds no longer index aarch64_operand_modifiers',
            },
            {
                file: AARCH64_OPC,
                from: 'return kind > AARCH64_MOD_LSL && kind <= AARCH64_MOD_SXTX;',
                to: 'return false;',
                stops: 'aarch64_extend_operator_p is no longer a kind range',
            },
            {
                file: TC_AARCH64,
                from: 'get_upper_str (name)',
                to: 'name',
                stops: 'modifiers are no longer hashed in lower and upper case',
            },
        ],
    },
    {
        name: 'armShifts',
        read: armShifts,
        files: { [TC_ARM]: ARM_SHIFT_SOURCE },
        expected: [
            ['asl', ['binutils:no-mixed-case', 'binutils:shift']],
            ['rrx', ['binutils:extend', 'binutils:no-mixed-case']],
            ['uxtw', ['binutils:no-mixed-case', 'binutils:no-upper-case', 'binutils:shift']],
        ],
        breakages: [
            {
                file: TC_ARM,
                from: 'if (shift != SHIFT_RRX)',
                to: 'if (other)',
                stops: 'parse_shift no longer reads a written shift and its amount',
            },
            {
                file: TC_ARM,
                from: 'str_hash_find_n (arm_shift_hsh, *str, p - *str)',
                to: 'other (p)',
                stops: 'parse_shift no longer reads a written shift and its amount',
            },
            {
                file: TC_ARM,
                from: `  { "asl", SHIFT_LSL },  { "ASL", SHIFT_LSL },
  { "rrx", SHIFT_RRX },  { "RRX", SHIFT_RRX },
  { "uxtw", SHIFT_UXTW }
`,
                to: '',
                stops: 'shift_names is empty',
            },
        ],
    },
    {
        name: 'aarch64PredicateQualifiers',
        read: aarch64PredicateQualifiers,
        files: {
            [TC_AARCH64]: `
parse_predication_for_operand (struct vector_type_el *parsed_type, char **str)
{
  switch (TOLOWER (*ptr))
    {
    case 'z':
      break;
    case 'm':
      break;
    }
}
`,
        },
        expected: [['m', []], ['z', []]],
        breakages: [
            {
                file: TC_AARCH64,
                from: 'switch (TOLOWER (*ptr))',
                to: 'switch (*ptr)',
                stops: 'parse_predication_for_operand reads no letter in any case',
            },
        ],
    },
    {
        name: 'x86Registers',
        read: x86Registers,
        files: { [REGISTERS]: REGISTER_TABLE },
        expected: [
            ['al', []],
            ['flat', ['binutils:RegFlat']],
            ['k1', ['binutils:RegMask']],
            ['st', ['index:2']],
        ],
        breakages: [
            {
                file: REGISTERS,
                from: 'flat, Class=SReg, 0, RegFlat, Dw2Inval, Dw2Inval',
                to: 'flat, Class=SReg, 0, RegFlat, Dw2Inval',
                stops: 'unexpected register row "flat, Class=SReg, 0, RegFlat, Dw2Inval"',
            },
            {
                file: REGISTERS,
                from: 'st, Class=RegFP|Instance=Accum|Tbyte',
                to: 'st, Class=RegFP|Tbyte',
                stops: '0 stack top registers instead of one',
            },
        ],
    },
]);

test('x86DefaultFlags stops when the check names no flag', () => {
    const tree = sourceTree('binutils-no-flags', {
        [TC_I386]: 'check_Scc_OszcOperations (const char *l)\n{\n  return false;\n}\n',
    });
    assertThrowsIncluding(() => x86DefaultFlags(tree), 'check_Scc_OszcOperations names no flag');
});

test('x86PrefixNames reads the words and the braced form of the prefix rows', () => {
    const file = 'opcodes/i386-opc.tbl';
    const prefixes = (scratch: string, table: string) =>
        x86PrefixNames(sourceTree(`binutils-prefixes-${scratch}`, { [file]: table }));
    assert.deepStrictEqual(
        prefixes('plain', 'lock, 0xf0, 0, IsPrefix\nadd, 0x00, 0, Modrm\n'),
        { literal: new Set(['lock']), pseudo: false },
    );
    assert.deepStrictEqual(
        prefixes('braced', 'rep.lock, 0xf3, 0, IsPrefix\n{<pseudo>}, 0x0, 0, IsPrefix\n'),
        { literal: new Set(['rep.lock']), pseudo: true },
    );
    assertThrowsIncluding(
        () => prefixes('bad', 'L{ock, 0xf0, 0, IsPrefix\n'),
        'unexpected prefix entry "L{ock"',
    );
});

test('shellCaseArms reads patterns and bodies, keeping nested cases in a body', () => {
    const text = `
  a*-*-linux* | \\
  b-*-*)  fmt=elf ;;
  c-*-*)  case x in
            y) fmt=coff ;;
          esac ;;
  d-*-*)  ;;
`;
    assert.deepStrictEqual(shellCaseArms(text, 'it'), [
        { patterns: ['a*-*-linux*', 'b-*-*'], body: '  fmt=elf ' },
        {
            patterns: ['c-*-*'],
            body: '  case x in\n            y) fmt=coff ;;\n          esac ',
        },
        { patterns: ['d-*-*'], body: '  ' },
    ]);
});

test('shellCaseArms stops on an arm it cannot read', () => {
    assertThrowsIncluding(() => shellCaseArms('a) fmt=elf\n', 'it'), 'it: an arm does not end');
    assertThrowsIncluding(() => shellCaseArms('a$b) x ;;\n', 'it'), 'it: unexpected arm pattern');
    assertThrowsIncluding(() => shellCaseArms('a) x ;;\nb\n', 'it'), 'it: text after the last arm');
});

test('globMatches takes the whole word and shell wildcards only', () => {
    const rows: [string, string, boolean][] = [
        ['arm*', 'armv7', true],
        ['arm*', 'xarm', false],
        ['i?86', 'i386', true],
        ['i?86', 'i86', false],
        ['[!a]rm', 'brm', true],
        ['[!a]rm', 'arm', false],
        ['[ab]rm', 'brm', true],
        ['a.b', 'a.b', true],
        ['a.b', 'axb', false],
        ['a+b', 'a+b', true],
        ['*', 'anything', true],
    ];
    for (const [glob, word, expected] of rows) {
        assert.strictEqual(globMatches(glob, word), expected, `${glob} on ${word}`);
    }
});

const CONFIGURE = 'gas/configure.tgt';

function builds(scratch: string, arms: string, cpu: string) {
    return gasBuilds(
        sourceTree(`binutils-builds-${scratch}`, {
            [CONFIGURE]: `# A comment\ncase \${generic_target} in\n${arms}esac\n`,
        }),
        cpu,
    );
}

test('gasBuilds reads the format and environment of each build, leaving the any-cpu arms out', () => {
    const arms = `  arm-*-elf*)      fmt=elf ;;
  arm-*-pe*)       fmt=coff em=pe ;;
  arm-*-wince)     fmt=coff em=wince-pe ;;
  aarch64-*-*)     fmt=macho
    case x in
      y) ;;
    esac ;;
  arm-*-bsd*)      fmt=aout em=386bsd ;;
  *-*-other*)      fmt=aout ;;
`;
    assert.deepStrictEqual(builds('arm', arms, 'arm'), [
        { format: 'elf', environment: 'generic' },
        { format: 'coff', environment: 'pe' },
        { format: 'coff', environment: 'wince-pe' },
    ]);
    assert.deepStrictEqual(builds('aarch64', arms, 'aarch64'), [
        { format: 'macho', environment: 'generic' },
    ]);
});

test('gasBuilds stops on a cpu without a format and on ECOFF', () => {
    assertThrowsIncluding(
        () => builds('none', '  arm-*-*)  fmt=elf ;;\n', 'x86'),
        'no object format for x86',
    );
    assertThrowsIncluding(
        () => builds('ecoff', '  arm-*-*)  fmt=ecoff ;;\n', 'arm'),
        'arm builds ECOFF',
    );
    assertThrowsIncluding(
        () => builds('multi', '  arm-*-*)  fmt=multi ;;\n', 'arm'),
        'arm builds ECOFF',
    );
});

test('configureDefines reads the defines of one format and cpu', () => {
    const tree = sourceTree('binutils-defines', {
        'gas/configure.ac': `case \${obj_format} in
  coff)
    case \${target_cpu_type} in
      i386) AC_DEFINE(I386COFF, 1, [Using i386 COFF?]) ;;
      arm) AC_DEFINE(ARMCOFF, 1, [Using ARM COFF?]) ;;
    esac
    ;;
  elf)
    case \${target_cpu_type} in
      *) ;;
    esac
    ;;
esac
`,
    });
    assert.deepStrictEqual(configureDefines(tree, 'i386', 'coff'), ['I386COFF']);
    assert.deepStrictEqual(configureDefines(tree, 'i386', 'elf'), []);
});

test('extraUnits reads the objects a cpu links and stops on one without C source', () => {
    const tree = sourceTree('binutils-extra', {
        'gas/configure.ac': `    case \${cpu_type} in
      aarch64* | arm*)
\tfor f in config/obj-elf-attr.o; do
\t  case " $extra_objects " in
\t    *" $f "*) ;;
\t    *) extra_objects="$extra_objects $f" ;;
\t  esac
\tdone
\t;;
    esac
    case \${cpu_type} in
      m68k)
\tf=config/m68k-parse.o
\tcase " $extra_objects " in
\t  *" $f "*) ;;
\t  *) extra_objects="$extra_objects $f" ;;
\tesac
\t;;
    esac
`,
        'gas/config/obj-elf-attr.c': '\n',
    });
    assert.deepStrictEqual(extraUnits(tree, 'arm'), ['gas/config/obj-elf-attr.c']);
    assert.deepStrictEqual(extraUnits(tree, 'i386'), []);
    assertThrowsIncluding(
        () => extraUnits(tree, 'm68k'),
        'm68k links config/m68k-parse.o, which has no C source',
    );
});

const PSEUDO_TABLE = `
static const pseudo_typeS md_pseudo_table[] =
{
  {"word", cons, 2},
  {"seh", s_seh, 1},
  {"skip" "x", s_space, 0},
  {NULL, NULL, 0}
};
`;

test('pseudoOps reads each row of the one table definition', () => {
    assert.deepStrictEqual(pseudoOps(PSEUDO_TABLE, 'md_pseudo_table', 'tc-x.c'), [
        { name: 'word', handler: 'cons', argument: '2' },
        { name: 'seh', handler: 's_seh', argument: '1' },
        { name: 'skipx', handler: 's_space', argument: '0' },
    ]);
});

test('pseudoOps stops on a missing or repeated table and on a row it cannot read', () => {
    assertThrowsIncluding(
        () => pseudoOps(PSEUDO_TABLE, 'other', 'tc-x.c'),
        'tc-x.c: 0 definitions of other',
    );
    assertThrowsIncluding(
        () => pseudoOps(PSEUDO_TABLE + PSEUDO_TABLE, 'md_pseudo_table', 'tc-x.c'),
        'tc-x.c: 2 definitions of md_pseudo_table',
    );
    assertThrowsIncluding(
        () =>
            pseudoOps(
                'const pseudo_typeS md_pseudo_table[] =\n{\n  {"word", cons},\n};\n',
                'md_pseudo_table',
                'tc-x.c',
            ),
        'is not a name, a handler and an argument',
    );
});

test('onlyRejects finds a handler that reports an error and skips the line', () => {
    assert.strictEqual(
        onlyRejects(' as_bad (("not supported; here")); ignore_rest_of_line (); '),
        true,
    );
    assert.strictEqual(onlyRejects(' as_bad (("x")); demand_empty_rest_of_line (); '), false);
    assert.strictEqual(onlyRejects(' as_bad (("x")); '), false);
    assert.strictEqual(onlyRejects(' int x; as_bad (("x")); ignore_rest_of_line (); '), false);
});

const KINDS = `
static seh_kind
seh_get_target_kind (void)
{
  if (!stdoutput)
    return seh_kind_unknown;
  switch (bfd_get_arch (stdoutput))
    {
    case bfd_arch_aarch64:
    case bfd_arch_arm:
      return seh_kind_arm;
    case bfd_arch_i386:
      switch (bfd_get_mach (stdoutput))
\t{
\tcase bfd_mach_x86_64:
\t  return seh_kind_x64;
\tdefault:
\t  break;
\t}
    case bfd_arch_mips:
      return seh_kind_mips;
    default:
      break;
    }
  return seh_kind_unknown;
}

static int
verify_target (const char *directive)
{
  if (seh_get_target_kind () == seh_kind_unknown)
    return 0;
  return 1;
}
`;

test('targetKinds follows each case of seh_get_target_kind, falling through', () => {
    assert.deepStrictEqual(targetKinds(KINDS, ['bfd_arch_arm'], 'x'), new Set(['seh_kind_arm']));
    assert.deepStrictEqual(
        targetKinds(KINDS, ['bfd_arch_i386', 'bfd_arch_iamcu'], 'x'),
        new Set(['seh_kind_x64', 'seh_kind_mips', 'seh_kind_unknown']),
    );
    assertThrowsIncluding(
        () =>
            targetKinds(
                KINDS.replace('return seh_kind_arm;', 'if (x) return seh_kind_arm;'),
                ['bfd_arch_arm'],
                'x',
            ),
        'seh_get_target_kind branches with if in a case',
    );
});

test('passesTargetCheck admits a handler only where its SEH kind is reachable', () => {
    const arm = () => new Set(['seh_kind_arm']);
    const unknown = () => new Set(['seh_kind_unknown']);
    const pushreg = ' if (!verify_context_and_target (".seh_pushreg", seh_kind_x64)) return; ';
    const narrow = ' if (!verify_context_and_target ((w ? ".seh_32" : ".seh_no32"), seh_kind_arm))';
    const proc = ' if (!verify_target (".seh_proc")) return; ';
    assert.strictEqual(passesTargetCheck(KINDS, pushreg, arm, 'x'), false);
    assert.strictEqual(passesTargetCheck(KINDS, `${narrow} return; `, arm, 'x'), true);
    assert.strictEqual(passesTargetCheck(KINDS, proc, unknown, 'x'), false);
    assert.strictEqual(passesTargetCheck(KINDS, proc, arm, 'x'), true);
    assert.strictEqual(passesTargetCheck(KINDS, ' expression (&e); ', unknown, 'x'), true);
});

test('unescapeC reads named and octal escapes and stops on any other', () => {
    assert.strictEqual(unescapeC('a\\tb\\n'), 'a\tb\n');
    assert.strictEqual(unescapeC('\\157p\\"\\\\'), 'op"\\');
    assertThrowsIncluding(() => unescapeC('\\q'), 'unexpected escape \\q');
});

test('aarch64Signature reads one slot per operand, leaving the rest out', () => {
    assert.strictEqual(
        aarch64Signature(
            '{ AARCH64_OPND_Rd, AARCH64_OPND_ADDR_PCREL19, AARCH64_OPND_NIL }, { AARCH64_OPND_QLF_X }',
        ),
        'OL',
    );
    assert.strictEqual(aarch64Signature('{ AARCH64_OPND_COND, AARCH64_OPND_SYSREG }'), 'CS');
    assert.strictEqual(aarch64Signature('{ AARCH64_OPND_NIL }'), '');
});

test('armSignature reads one slot per operand, in lower case when optional', () => {
    assert.strictEqual(armSignature('{OP_oRR, OP_EXP, OP_stop}'), 'oL');
    assert.strictEqual(armSignature('{OP_RR, OP_COND}'), 'OC');
    assert.strictEqual(armSignature('{OP_wPSR, OP_RR}'), 'SO');
    assert.strictEqual(armSignature('{OP_stop}'), '');
});

const APP = 'gas/app.c';
const DEMO_HEADER = 'gas/config/tc-demo.h';
const DEMO = 'gas/config/tc-demo.c';
const LEX = [
    'static char lex[256] = {',
    "  [' ']  = LEX_IS_WHITESPACE,",
    "  ['$'] = LEX_IS_SYMBOL_COMPONENT,",
    "  ['_'] = LEX_IS_SYMBOL_COMPONENT, ['a'] = LEX_IS_SYMBOL_COMPONENT,",
    "  ['\\''] = LEX_IS_SYMBOL_COMPONENT,",
    '#define INIT2(n) [n] = LEX_IS_SYMBOL_COMPONENT, \\',
    '                 [(n) + 1] = LEX_IS_SYMBOL_COMPONENT',
    '  INIT128 (128),',
    '};',
    '',
].join('\n');
const DEMO_HEADER_TEXT = [
    '#include "obj-format.h"',
    '#define tc_symbol_chars demo_symbol_chars',
    '#ifdef TE_PE',
    '#define tc_comment_chars pe_comment_chars',
    '#else',
    '#define tc_comment_chars demo_comment_chars',
    '#endif',
    '',
].join('\n');
const DEMO_TEXT = [
    '#include "as.h"',
    '#if MAX_OPERANDS != 5',
    '#error "MAX_OPERANDS must be 5."',
    '#endif',
    'static int unrelated (void) { return 0; }',
    '/* Characters that start an operand.  */',
    'const char demo_symbol_chars[] = "*[#;$"',
    '#ifdef LEX_AT',
    '\t"@"',
    '#endif',
    '\t;',
    '#if defined (OBJ_ELF) && !defined (TE_LINUX)',
    'const char *demo_comment_chars = "#/";',
    '#else',
    'const char *demo_comment_chars = "#";',
    '#endif',
    'const char line_comment_chars[] = "#";',
    'const char line_separator_chars[] = ";";',
    '',
].join('\n');

test('scrubberBase reads the symbol characters of the scrubber lex table', () => {
    const tree = sourceTree('binutils-scrubber-base', { [APP]: LEX });
    assert.strictEqual(scrubberBase(tree), "$'_a");
});

test('scrubberBase stops when the lex table changes its symbol characters', () => {
    const tree = (scratch: string, text: string) =>
        sourceTree(`binutils-scrubber-base-${scratch}`, { [APP]: text });
    assertThrowsIncluding(
        () => scrubberBase(tree('high', LEX.replace('  INIT128 (128),\n', ''))),
        'lex no longer makes the bytes 128 to 255 symbol characters',
    );
    assertThrowsIncluding(
        () => scrubberBase(tree('none', LEX.replace(/\['.+'\] = LEX_IS_SYMBOL_COMPONENT,/g, ''))),
        'lex names no symbol character',
    );
});

test('scrubberSymbols reads the target symbols of an ELF Linux build without its comment and separator characters', () => {
    const tree = sourceTree('binutils-scrubber-symbols', {
        [DEMO_HEADER]: DEMO_HEADER_TEXT,
        [DEMO]: DEMO_TEXT,
    });
    assert.strictEqual(scrubberSymbols(tree, 'demo', '$_a'), '*[');
    const plain = sourceTree('binutils-scrubber-plain', {
        [DEMO_HEADER]: '#define tc_comment_chars demo_comment_chars\n',
        [DEMO]: DEMO_TEXT,
    });
    assert.strictEqual(scrubberSymbols(plain, 'demo', '$_a'), '');
});

test('scrubberSymbols stops on a symbol character that starts a comment and on an unclear definition', () => {
    const tree = (scratch: string, from: string, to: string) =>
        sourceTree(`binutils-scrubber-${scratch}`, {
            [DEMO_HEADER]: DEMO_HEADER_TEXT,
            [DEMO]: DEMO_TEXT.replace(from, to),
        });
    assertThrowsIncluding(
        () =>
            scrubberSymbols(
                tree('comment', 'demo_comment_chars = "#";', 'demo_comment_chars = "#a";'),
                'demo',
                '$_a',
            ),
        'gas/config/tc-demo.c: the symbol character a also starts a comment or line',
    );
    assertThrowsIncluding(
        () =>
            scrubberSymbols(
                tree(
                    'twice',
                    'const char line_separator_chars[] = ";";',
                    'const char line_separator_chars[] = ";";\nchar demo_symbol_chars[] = "x";',
                ),
                'demo',
                '$_a',
            ),
        'an ELF Linux build defines demo_symbol_chars 2 times',
    );
});
