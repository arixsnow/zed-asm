// SPDX-License-Identifier: MIT

const BLANK = '[ \\t\\f\\v\\r]';
const CLANG_ONLY = ['ARM_APPLE'];
const QUESTION_STARTS = ['x86'];
const AT_NAMES = ['X86_GAS'];
const GAS_NAME = '[A-Za-z0-9_.$?]';
const GAS_MACRO_MARK = '\\\\[@+]';
const GAS_QUOTED_NAME = '"(?:[^"\\\\]|\\\\.)*"';
const HEX = '[0-9a-fA-F]';
const DECIMAL = '[1-9][0-9]*';
const OCTAL = '0[0-7]*';
const BINARY = '0[bB][01]+';
const GAS_HEX = `0[xX]${HEX}*`;
const GAS_HEX_BIGNUM = `0[xX]${HEX}{0,8}(_${HEX}{0,8}){3}`;
const CLANG_HEX = `0[xX]${HEX}+`;
const GAS_INTEGER_SUFFIX = '([uU][lL]{0,2}|[lL]{1,2}[uU]?)?';
const CLANG_INTEGER_SUFFIX = '[uU]?[lL]{0,2}';
const CLANG_SUFFIX_LETTERS = '([uU][lL]{0,2}|[lL]{1,2})';
const EXPONENT = '[eE][+-]?[0-9]*';
const CLANG_EXPONENT = '[eE][+-]?[0-9]+';
const HEX_FLOAT = `0[xX](${HEX}+(\\.${HEX}*)?|\\.${HEX}+)[pP][+-]?[0-9]+`;
const NAN_INF = '[sSqQ]?[nN][aA][nN]|[iI][nN][fF]([iI][nN][iI][tT][yY])?';
const CLANG_NAN_INF = '[nN][aA][nN]|[iI][nN][fF]([iI][nN][iI][tT][yY])?';
const ATOF_DIGITS = `[0-9]+(\\.[0-9]*)?(${EXPONENT})?|\\.[0-9]*(${EXPONENT})?|${EXPONENT}`;
const ATOF_BODY = `[+-]?(${NAN_INF}|${ATOF_DIGITS})?`;
const ATOF_FILLED = `[+-]?(${NAN_INF}|${ATOF_DIGITS})`;
const ATOF_NOT_BINARY = [
    `[+-]?(${NAN_INF})`,
    `[+-](${ATOF_DIGITS})?`,
    `[2-9][0-9]*(\\.[0-9]*)?(${EXPONENT})?`,
    `\\.[0-9]*(${EXPONENT})?`,
    EXPONENT,
].join('|');
const GAS_FLOAT_LETTERS = { common: 'dDFreEgG', x86: 'hH', arm: 'RsSpPhH' };
const NASM_NAME = '[A-Za-z0-9_$#@~.?]';
const NASM_NAME_START = '[A-Za-z_@]';
const NASM_CONTEXT_START = '[A-Za-z0-9_#@~.?]';
const NASM_EXPONENT = '[eE][+-]?[0-9_]*';
const NASM_BINARY_EXPONENT = '[pP][+-]?[0-9][0-9_]*';
const LABEL_PARENTHESES_DEPTH = 8;

function parentheses(depth) {
    const inner = depth === 1 ? '[^()]' : `(?:[^()]|${parentheses(depth - 1)})`;
    return `\\(${inner}*\\)`;
}

function nasmRadixFloats(prefix, digit) {
    return [
        `${prefix}(${digit}+\\.${digit}*|\\.${digit}+)(${NASM_BINARY_EXPONENT})?`,
        `${prefix}${digit}+${NASM_BINARY_EXPONENT}`,
    ];
}

function gasNumbers({ clang, archs }, identifier, dotName) {
    const integers = clang
        ? [`(${DECIMAL}|${OCTAL}|${CLANG_HEX}|${BINARY})${CLANG_INTEGER_SUFFIX}`]
        : [`(${DECIMAL}|${OCTAL}|${GAS_HEX}|${GAS_HEX_BIGNUM}|${BINARY})${GAS_INTEGER_SUFFIX}`];
    const clangFloats = [
        `(0|${DECIMAL})\\.[0-9]*(${EXPONENT})?`,
        `${DECIMAL}${EXPONENT}`,
        HEX_FLOAT,
    ];
    const letters = [
        GAS_FLOAT_LETTERS.common,
        ...archs.map((arch) => GAS_FLOAT_LETTERS[arch]),
    ].join('');
    const gnuFloats = clang ? [] : [
        `0[${[...new Set(letters)].join('')}]${ATOF_BODY}`,
        `0f${ATOF_FILLED}`,
        ...(archs.includes('x86') ? [`0B(${ATOF_NOT_BINARY})?`] : []),
    ];
    const plainFloats = clang
        ? [
            OCTAL,
            DECIMAL,
            `(0|${DECIMAL})\\.[0-9]*(${CLANG_EXPONENT})?`,
            `${DECIMAL}${CLANG_EXPONENT}`,
            `\\.[0-9]+(${CLANG_EXPONENT})?`,
            HEX_FLOAT,
            CLANG_NAN_INF,
        ]
        : [NAN_INF, ATOF_DIGITS, HEX_FLOAT];
    return [
        { token: 'integer', form: integers.join('|') },
        { token: 'float', form: [...clangFloats, ...gnuFloats].join('|') },
        {
            token: 'numeric_label',
            form: [
                `(${OCTAL}|${DECIMAL}|${BINARY})${CLANG_INTEGER_SUFFIX}[bf]`,
                `${CLANG_HEX}${CLANG_SUFFIX_LETTERS}[bf]`,
            ].join('|'),
        },
        {
            token: '_dot_float',
            form: `\\.[0-9]+(${EXPONENT})?`,
            rival: { token: '_dot_identifier', form: dotName },
        },
        ...(clang ? [] : [{
            token: '_prefixed_float',
            form: `0[A-Za-z](:[0-9a-fA-F_]*|${ATOF_BODY})|:[0-9a-fA-F_]*`,
        }]),
        {
            token: '_float_literal',
            form: plainFloats.join('|'),
            rival: { token: 'identifier', form: identifier },
        },
    ];
}

function gas({ dialect, archs }) {
    const clang = CLANG_ONLY.includes(dialect);
    const at = AT_NAMES.includes(dialect) ? '@' : '';
    const question = !clang && archs.some((arch) => QUESTION_STARTS.includes(arch)) ? '?' : '';
    const name = `[A-Za-z0-9_.$?${at}]`;
    const start = `[A-Za-z_${question}${at}]`;
    const identifier = `${start}${name}*`;
    const dotName = `\\.${name}+`;
    const dollarName = `\\$${name}*`;
    const macroName = `\\\\\\.?[A-Za-z_${question}]${GAS_NAME}*`;
    const macroArgument = `${macroName}|${GAS_MACRO_MARK}`;
    return {
        gnuAs: !clang,
        inputEnd: true,
        spacedJoins: true,
        oneLabelPerLine: false,
        nameCharacter: new RegExp(name),
        nameStart: new RegExp(start),
        identifier: new RegExp(identifier),
        dotIdentifier: new RegExp(dotName),
        dollarName: new RegExp(dollarName),
        localIdentifier: new RegExp(`\\.L${name}*`),
        numbers: () => gasNumbers({ clang, archs }, identifier, dotName),
        escapedQuote: '"',
        macroName: new RegExp(macroName),
        macroMark: new RegExp(GAS_MACRO_MARK),
        labelName: ({ dollarLabels = false, name: labelStart = identifier } = {}) => {
            const word = [
                labelStart,
                dotName,
                dollarName,
                dollarLabels ? '[0-9]+\\$?' : '[0-9]+',
                GAS_QUOTED_NAME,
            ];
            const head = [labelStart, dotName, dollarName, macroArgument];
            const piece = [macroArgument, '\\\\\\(\\)', `${name}+`];
            return new RegExp(
                [
                    `(?:${word.join('|')})(?:${BLANK}*${parentheses(LABEL_PARENTHESES_DEPTH)})?`,
                    `(?:${head.join('|')})(?:${piece.join('|')})*`,
                ].join('|'),
            );
        },
    };
}

function nasm() {
    const name = NASM_NAME;
    const start = NASM_NAME_START;
    const plainName = `${start}${name}*`;
    const questionName = `\\?${name}+`;
    const escapedName = `\\$(?:${plainName}|${questionName}|\\$${name}+)`;
    const identifier = `${plainName}|${questionName}|${escapedName}`;
    const dotIdentifier = `\\$?\\.${name}*`;
    const digitName = `\\$[0-9]${name}*`;
    return {
        spacedJoins: false,
        oneLabelPerLine: true,
        nameCharacter: new RegExp(NASM_NAME),
        identifier: new RegExp(identifier),
        dotIdentifier: new RegExp(dotIdentifier),
        nameStart: new RegExp(NASM_NAME_START),
        numbers: () => [
            {
                token: 'integer',
                form: [
                    '0[xXhH][0-9a-fA-F_]+',
                    '[0-9][0-9a-fA-F_]*[hHxX]',
                    '\\$[0-9][0-9a-fA-F_]*',
                    '0[oOqQ][0-7_]+',
                    '[0-7][0-7_]*[oOqQ]',
                    '0[bByY][01_]+',
                    '[01][01_]*[bByY]',
                    '0[dDtT][0-9_]+',
                    '[0-9][0-9_]*[dDtT]',
                    '[0-9][0-9_]*',
                ].join('|'),
            },
            {
                token: 'float',
                form: [
                    `[0-9][0-9_]*\\.[0-9_]*(${NASM_EXPONENT})?`,
                    `[0-9][0-9_]*${NASM_EXPONENT}`,
                    `0[dDtT]([0-9_]+\\.[0-9_]*|\\.[0-9_]+)(${NASM_EXPONENT})?`,
                    `0[dDtT][0-9_]+${NASM_EXPONENT}`,
                    ...nasmRadixFloats('0[xXhH]', '[0-9a-fA-F_]'),
                    `\\$[0-9][0-9a-fA-F_]*\\.[0-9a-fA-F_]*(${NASM_BINARY_EXPONENT})?`,
                    `\\$[0-9][0-9a-fA-F_]*${NASM_BINARY_EXPONENT}`,
                    ...nasmRadixFloats('0[oOqQ]', '[0-7_]'),
                    ...nasmRadixFloats('0[bByY]', '[01_]'),
                    '[0-9][0-9_]*[pP]',
                    '0[pP][0-9_]+',
                ].join('|'),
            },
            { token: '_digit_name', form: digitName, precedence: -1 },
        ],
        labelName: ({ name: labelStart = plainName } = {}) =>
            new RegExp(
                [
                    escapedName,
                    digitName,
                    labelStart,
                    questionName,
                    dotIdentifier,
                    `%%${name}+`,
                    `%\\$+${NASM_CONTEXT_START}${name}*`,
                ].join('|'),
            ),
        escapedQuote: '`',
    };
}

module.exports = { gas, nasm };
