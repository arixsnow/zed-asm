// SPDX-License-Identifier: MIT

'use strict';

const repository = 'https://github.com/arixsnow/zed-asm';

const extension = {
    id: 'asm',
    name: 'Asm',
    version: '0.1.0',
    description:
        'ARM and x86 assembly as GNU as, clang, nasm and yasm read it, Apple arm64 included: dialect-exact highlighting, outline, breadcrumbs, text objects and block indentation.',
    authors: ['Arka Mondal <arka@arkamondal.net>'],
    license: 'MIT',
    repository,
    grammarRev: 'fab895a21a0655fb25c4a6af6bdb7010da022d18',
};

const syntaxes = {
    gas: {
        blockComments: true,
        brackets: [
            { start: '{', end: '}', close: true, newline: false },
            { start: '[', end: ']', close: true, newline: false },
            { start: '(', end: ')', close: true, newline: false },
            { start: '"', end: '"', close: true, newline: false, not_in: ['string'] },
            { start: "'", end: "'", close: true, newline: false, not_in: ['string', 'comment'] },
            { start: '/*', end: ' */', close: true, newline: false, not_in: ['string', 'comment'] },
        ],
        overrides: { preproc: { line_comments: ['// '] } },
    },
    nasm: {
        blockComments: false,
        brackets: [
            { start: '{', end: '}', close: true, newline: false },
            { start: '[', end: ']', close: true, newline: false },
            { start: '(', end: ')', close: true, newline: false },
            { start: '"', end: '"', close: true, newline: false, not_in: ['string'] },
            { start: '`', end: '`', close: true, newline: false, not_in: ['string'] },
            { start: "'", end: "'", close: true, newline: false, not_in: ['string', 'comment'] },
        ],
    },
};

const blocks = [
    { openers: ['MACRO_OPEN'], clauses: [], closer: 'MACRO_CLOSE' },
    {
        openers: [
            'IF_OPEN',
            'IF_NAME_OPEN',
            'IF_TEXT_OPEN',
            'IF_COMPARE_OPEN',
            'IF_STRINGS_OPEN',
            'IF_MACRO_OPEN',
            'IF_RAW_OPEN',
        ],
        clauses: ['ELSEIF', 'ELSEIF_MACRO', 'ELSEIF_RAW', 'ELSE'],
        closer: 'CONDITIONAL_CLOSE',
    },
    { openers: ['REPT_OPEN', 'IRP_OPEN', 'IRPC_OPEN'], clauses: [], closer: 'REPEAT_CLOSE' },
    { openers: ['STRUC_OPEN'], clauses: [], closer: 'STRUC_CLOSE', syntax: 'nasm' },
    { openers: ['ISTRUC_OPEN'], clauses: [], closer: 'ISTRUC_CLOSE', syntax: 'nasm' },
];

const languages = [
    {
        dir: 'asm',
        name: 'Assembly',
        grammar: 'asm_auto',
        dialect: 'AUTO',
        syntax: 'gas',
        archs: ['arm', 'x86'],
        pathSuffixes: ['s', 'S', 'sx'],
        modelineAliases: ['asm', 'gas', 'assembly'],
        lineComments: ['// ', '# ', '@ ', '; '],
        wordCharacters: ['.', '$', '%'],
    },
    {
        dir: 'arm',
        name: 'ARM Assembly',
        grammar: 'asm_arm',
        dialect: 'ARM',
        syntax: 'gas',
        archs: ['arm'],
        pathSuffixes: [],
        modelineAliases: ['arm', 'arm64', 'aarch64', 'aarch32', 'thumb'],
        lineComments: ['// ', '# ', '@ '],
        wordCharacters: ['.', '$', '%'],
    },
    {
        dir: 'arm-apple',
        name: 'ARM Assembly (Apple)',
        grammar: 'asm_arm_apple',
        dialect: 'ARM_APPLE',
        syntax: 'gas',
        archs: ['arm'],
        pathSuffixes: [],
        modelineAliases: ['arm64-apple', 'apple-arm64', 'darwin-arm64'],
        lineComments: ['// ', '# ', '; '],
        wordCharacters: ['.', '$', '%'],
    },
    {
        dir: 'x86-gas',
        name: 'x86 Assembly (GAS)',
        grammar: 'asm_x86_gas',
        dialect: 'X86_GAS',
        syntax: 'gas',
        archs: ['x86'],
        pathSuffixes: [],
        modelineAliases: ['x86', 'x86_64', 'x64', 'amd64', 'i386'],
        lineComments: ['// ', '# '],
        wordCharacters: ['.', '$', '%'],
    },
    {
        dir: 'x86-nasm',
        name: 'x86 Assembly (NASM)',
        grammar: 'asm_x86_nasm',
        dialect: 'X86_NASM',
        syntax: 'nasm',
        archs: ['x86'],
        pathSuffixes: ['asm', 'ASM', 'nasm', 'yasm'],
        modelineAliases: ['nasm', 'yasm'],
        lineComments: ['; '],
        wordCharacters: ['.', '$', '%', '?', '@', '#'],
    },
];

const shared = {
    autoclose_before: ',;)]}',
    debuggers: ['CodeLLDB', 'GDB'],
};

module.exports = { extension, syntaxes, blocks, languages, shared };
