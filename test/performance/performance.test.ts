// SPDX-License-Identifier: MIT

import { test } from 'bun:test';
import assert from 'node:assert/strict';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

import { filesUnder, ROOT } from '../../scripts/lib/files.ts';
import { languageArgs, run } from '../../scripts/lib/grammars.ts';
import { manifest } from '../../scripts/lib/manifest.ts';
import { parseInstructions, queryInstructions } from '../../scripts/lib/measure.ts';
import { inParallel } from '../../scripts/lib/parallel.ts';
import { PRINTABLE } from '../lib/parse.ts';

const SCRATCH = join(ROOT, '.build', 'performance');
const BASE_SIZE = 25_000;
const EDIT_SIZE = 600_000;
const MAX_GROWTH = 2.15;
const MAX_EDIT_SHARE = 0.1;
const SWEEP_LENGTH = 2_000;
const SWEEP_CHUNK = 24;
const BLOCK_LINES = 2_500;
const RELEX_COPIES = 200;

const VALID = readFileSync(join(ROOT, 'test', 'fixtures', 'x86-att', 'basics.s'), 'utf8');

function generator(seed: number): () => number {
    let state = seed;
    return () => {
        state = (state * 1103515245 + 12345) & 0x7fffffff;
        return state / 0x7fffffff;
    };
}

function repeatLines(lines: string[], size: number, seed: number): string {
    const random = generator(seed);
    const parts: string[] = [];
    let length = 0;
    while (length < size) {
        const line = `${lines[Math.floor(random() * lines.length)]}\n`;
        parts.push(line);
        length += line.length;
    }
    return parts.join('');
}

const HOSTILE: Record<string, (size: number) => string | Uint8Array> = {
    'punctuation garbage': (size) => {
        const random = generator(7);
        const alphabet = ')(,]*&^!~[}{<>|?+-=';
        const lines = Array.from(
            { length: 64 },
            () =>
                Array.from({ length: 60 }, () => alphabet[Math.floor(random() * alphabet.length)])
                    .join(''),
        );
        return repeatLines(lines, size, 11);
    },
    'one long line': (size) =>
        `mov x0, ${Array.from({ length: size / 3 }, (_, index) => `a${index % 10}`).join('+')}\n`,
    'nested parentheses': (size) => `mov x0, ${'('.repeat(size / 2)}1${')'.repeat(size / 2)}\n`,
    'unclosed parentheses': (size) => `mov x0, ${'('.repeat(size)}\nnop\n`,
    'unclosed block comment': (size) => `/*\n${VALID.repeat(Math.ceil(size / VALID.length))}`,
    'unterminated strings': (size) => '.ascii "abc\n'.repeat(Math.ceil(size / 12)),
    'binary bytes': (size) => {
        const random = generator(3);
        return Uint8Array.from({ length: size }, () => Math.floor(random() * 256));
    },
    'joined preprocessor lines': (size) =>
        `${'#define X 1 \\\n'.repeat(Math.ceil(size / 14))}nop\n`,
    'many labels on one line': (size) =>
        `${Array.from({ length: size / 4 }, (_, index) => `l${index % 100}:`).join(' ')} nop\n`,
    'glued relocations on one line': (size) =>
        `.long ${Array.from({ length: size / 6 }, () => 'a@PLT').join('+')}\n`,
    'many commas': (size) => `mov x0${','.repeat(size)}\nnop\n`,
    'hash comments': (size) => 'nop # x\n'.repeat(Math.ceil(size / 8)),
    'nested blocks': (size) => `${'.if 1\n'.repeat(size / 12)}nop\n${'.endif\n'.repeat(size / 12)}`,
    'unclosed blocks': (size) => '.if 1\n'.repeat(size / 6),
    'unclosed blocks ending in a broken line': (size) => `${'.if 1\n'.repeat(size / 6)}.`,
    'many clauses': (size) => `.if 1\n${'.elseif 1\nnop\n'.repeat(size / 14)}.endif\n`,
    'glued macro arguments': (size) => `.macro m a\nnop\\a${'\\a'.repeat(size / 2)}\n.endm\n`,
    'many macro parameters': (size) =>
        `.macro m ${
            Array.from({ length: size / 5 }, (_, index) => `a${index % 100}`).join(', ')
        }\n.endm\n`,
    'long .irp list': (size) =>
        `.irp r, ${
            Array.from({ length: size / 4 }, (_, index) => index % 100).join(', ')
        }\nnop\n.endr\n`,
    'stray labels in one operand': (size) => `mov x0, :${'a:'.repeat(size / 2)}\nnop\n`,
    'mixed broken lines': (size) =>
        repeatLines(
            [
                'mov x0, #1',
                'mov x0,',
                ')(',
                '"unterminated',
                'nop // c',
                '#define A 1 \\',
                'b: c:',
                '.byte 1,,2',
            ],
            size,
            5,
        ),
    'valid code': (size) => VALID.repeat(Math.ceil(size / VALID.length)),
    'unclosed NASM conditionals': (size) => '%if 1\n'.repeat(size / 6),
    'long NASM define value': (size) => `%define X ${'a'.repeat(size)}\nnop\n`,
    'many macro-local labels': (size) => `%macro m 0\n${'%%x:\n'.repeat(size / 5)}%endmacro\n`,
    'glued name on one line': (size) => `x${'%+y'.repeat(size / 3)}:\n`,
    'spaced glues on one line': (size) => `x${' %+ y'.repeat(size / 6)}:\n`,
    'long call statement': (size) => `g(${'a, '.repeat(size / 3)}a)\n`,
    'nested macro argument groups': (size) =>
        `m ${'('.repeat(size / 5)}a${', a)'.repeat(size / 5)}\n`,
    'nested macro argument braces': (size) => `m ${'{'.repeat(size / 2)}a${'}'.repeat(size / 2)}\n`,
    'words before an operand': (size) => `mov eax, ${'W '.repeat(size / 2)}ebx\n`,
};

function write(name: string, content: string | Uint8Array): string {
    mkdirSync(SCRATCH, { recursive: true });
    const file = join(SCRATCH, name);
    if (typeof content === 'string') {
        writeFileSync(file, content);
    } else {
        writeFileSync(file, content);
    }
    return file;
}

async function assertLinear<T extends { label: string }>(
    cases: T[],
    count: (item: T) => Promise<number[]>,
): Promise<void> {
    const growths = await inParallel(cases, async (item) => {
        const [small, large] = await count(item);
        return { label: item.label, growth: large / small };
    });
    const failures = growths
        .filter(({ growth }) => !(growth <= MAX_GROWTH))
        .map(({ label, growth }) =>
            `${label}: doubling the input multiplied the instructions by ${growth.toFixed(2)}`
        );
    assert.ok(failures.length === 0, failures.join('\n'));
}

test('hostile input costs instructions in proportion to its size', async () => {
    const cases = Object.entries(HOSTILE).flatMap(([kind, make]) => {
        const name = kind.replaceAll(' ', '-');
        const files = [
            write(`${name}-1.s`, make(BASE_SIZE)),
            write(`${name}-2.s`, make(2 * BASE_SIZE)),
        ];
        return ['asm_auto', 'asm_x86_nasm'].map((grammar) => ({
            label: `${grammar} ${kind}`,
            grammar,
            files,
        }));
    });
    await assertLinear(cases, ({ grammar, files }) => parseInstructions(grammar, files));
});

interface EditCase {
    label: string;
    grammar: string;
    file: string;
    edit: string;
}

async function assertReused(cases: EditCase[]): Promise<void> {
    const counts = await inParallel(
        cases,
        ({ grammar, file, edit }) => parseInstructions(grammar, [file], [edit]),
    );
    const failures = cases.flatMap(({ label }, index) => {
        const [parse, edit] = counts[index];
        return edit <= MAX_EDIT_SHARE * parse
            ? []
            : [`${label}: an edit took ${edit} instructions against ${parse} for a full parse`];
    });
    assert.ok(failures.length === 0, failures.join('\n'));
}

test('a one-character edit reuses the tree instead of reparsing the file', async () => {
    const fixtures: Record<string, string> = {
        asm_auto: 'x86-att/basics.s',
        asm_arm: 'a64-gnu/basics.s',
        asm_arm_apple: 'a64-apple/basics.s',
        asm_x86_gas: 'x86-intel/basics.s',
        asm_x86_nasm: 'x86-nasm/basics.asm',
    };
    await assertReused(manifest.languages.map(({ grammar }) => {
        const text = readFileSync(join(ROOT, 'test', 'fixtures', fixtures[grammar]), 'utf8');
        const copies = Math.ceil(EDIT_SIZE / text.length);
        const middle = Math.floor((copies * text.split('\n').length) / 2);
        return {
            label: grammar,
            grammar,
            file: write(`edit-${grammar}.s`, text.repeat(copies)),
            edit: `${middle},0 0  `,
        };
    }));
});

test('an edit inside a block, or typed at the end of a file inside an open block, reuses the tree', async () => {
    const fixtures: Record<string, string> = {
        asm_auto: 'x86-att/basics.s',
        asm_arm: 'a64-gnu/basics.s',
        asm_arm_apple: 'a64-apple/basics.s',
        asm_x86_gas: 'x86-att/basics.s',
    };
    await assertReused(
        Object.entries(fixtures).flatMap(([grammar, fixture]) => {
            const text = readFileSync(join(ROOT, 'test', 'fixtures', fixture), 'utf8');
            const copies = Math.ceil(EDIT_SIZE / text.length);
            const rows = copies * (text.split('\n').length - 1);
            const shapes: [string, string, string][] = [
                [
                    'inside-one-block',
                    `.rept 2\n${text.repeat(copies)}.endr\n`,
                    `${Math.floor(rows / 2)},0 0  `,
                ],
                ['end-of-open-block', `.if 1\n${text.repeat(copies)}`, `${rows + 1},0 0 .`],
            ];
            return shapes.map(([name, source, edit]) => ({
                label: `${grammar} ${name}`,
                grammar,
                file: write(`edit-${name}-${grammar}.s`, source),
                edit,
            }));
        }),
    );
});

function editedTokens(grammar: string, name: string, source: string, edit: string): number {
    const file = write(`relex-${name}-${grammar}.s`, source);
    const { output } = run('tree-sitter', [
        'parse',
        '--debug=normal',
        ...languageArgs(grammar),
        file,
        '--edits',
        edit,
    ]);
    const reparse = output.split(/^done$/m)[1] ?? '';
    return reparse.match(/^lexed_lookahead /gm)?.length ?? 0;
}

test('an edit lexes the same few tokens however many functions the file holds', () => {
    const failures: string[] = [];
    const fixtures: Record<string, string> = {
        asm_auto: 'x86-att/basics.s',
        asm_arm: 'a64-gnu/basics.s',
        asm_arm_apple: 'a64-apple/basics.s',
        asm_x86_gas: 'x86-att/basics.s',
        asm_x86_nasm: 'x86-nasm/basics.asm',
    };
    for (const { grammar, syntax } of manifest.languages) {
        const text = readFileSync(join(ROOT, 'test', 'fixtures', fixtures[grammar]), 'utf8');
        const rows = text.split('\n').length - 1;
        const shapes: [string, (copies: number) => string, number][] = [
            ['top-level', (copies) => text.repeat(copies), 0],
        ];
        if (syntax === 'gas') {
            shapes.push(['in-a-block', (copies) => `.rept 2\n${text.repeat(copies)}.endr\n`, 1]);
        }
        for (const [name, make, offset] of shapes) {
            const [small, large] = [RELEX_COPIES, 2 * RELEX_COPIES].map((copies) =>
                editedTokens(grammar, name, make(copies), `${(copies * rows) / 2 + offset},0 0  `)
            );
            if (small !== large) {
                failures.push(
                    `${grammar} ${name}: the edit lexed ${small} tokens, then ${large} in twice the file`,
                );
            }
        }
    }
    assert.ok(failures.length === 0, failures.join('\n'));
});

function sweepLine(unit: string, length: number): string {
    return `nop ${unit.repeat(length / unit.length)}\nnop\n`;
}

test('a line of any printable character, repeated, costs instructions in proportion to its length', async () => {
    const units = [...new Set(PRINTABLE.flatMap((char) => [char, `${char} `, `${char}a`]))];
    const sources = units.map((unit, index) =>
        [1, 2].map((size) =>
            write(`sweep-${index}-${size}.s`, sweepLine(unit, size * SWEEP_LENGTH))
        )
    );
    const chunks = manifest.languages.flatMap(({ grammar }) =>
        Array.from({ length: Math.ceil(units.length / SWEEP_CHUNK) }, (_, index) => ({
            grammar,
            first: index * SWEEP_CHUNK,
        }))
    );
    const counts = await inParallel(
        chunks,
        ({ grammar, first }) =>
            parseInstructions(grammar, sources.slice(first, first + SWEEP_CHUNK).flat()),
    );
    const cases = chunks.flatMap(({ grammar, first }, chunk) =>
        units.slice(first, first + SWEEP_CHUNK).map((unit, index) => ({
            label: `${grammar} ${JSON.stringify(unit)}`,
            counts: counts[chunk].slice(2 * index, 2 * index + 2),
        }))
    );
    await assertLinear(cases, (item) => Promise.resolve(item.counts));
});

const BLOCK_SHAPES: [string, string, (lines: number) => string][] = [
    ['one function', 'core', (lines) => `f:\n${'    nop\n'.repeat(lines)}`],
    ['one macro body', 'gas', (lines) => `.macro m\n${'    nop\n'.repeat(lines)}.endm\n`],
    ['one .if body', 'gas', (lines) => `.if 1\n${'    nop\n'.repeat(lines)}.endif\n`],
    ['one .rept body', 'gas', (lines) => `.rept 2\n${'    nop\n'.repeat(lines)}.endr\n`],
];

test('every query costs instructions in proportion to the size of the block it runs over', async () => {
    const cases = manifest.languages.flatMap(({ dir, grammar, syntax }) => {
        const queries = filesUnder(join(ROOT, 'languages', dir)).filter((name) =>
            name.endsWith('.scm')
        );
        return BLOCK_SHAPES.filter(([, source]) => source === 'core' || source === syntax).flatMap(
            ([shape, , make]) => {
                const name = shape.replaceAll(/[^a-z]+/g, '-');
                const files = [1, 2].map((size) =>
                    write(`query-${name}-${grammar}-${size}.s`, make(size * BLOCK_LINES))
                );
                return queries.map((query) => ({
                    label: `${grammar} ${query} on ${shape}`,
                    grammar,
                    query: join('languages', dir, query),
                    files,
                }));
            },
        );
    });
    await assertLinear(cases, async ({ grammar, query, files }) => [
        await queryInstructions(grammar, query, files[0]),
        await queryInstructions(grammar, query, files[1]),
    ]);
});
