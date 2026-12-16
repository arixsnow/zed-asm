// SPDX-License-Identifier: MIT

import { test } from 'bun:test';
import assert from 'node:assert/strict';
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

import { emptyDir, ROOT } from '../../scripts/lib/files.ts';
import { languageArgs, run, runAsync } from '../../scripts/lib/grammars.ts';
import { manifest } from '../../scripts/lib/manifest.ts';
import { inParallel } from '../../scripts/lib/parallel.ts';
import { fixtures } from '../../scripts/verify-fixtures.ts';
import { treeText } from '../lib/parse.ts';

const INSERTED = ' \t\n:,.$#%()[]{}0123456789abcexyzLR\\;+-*/"\'@_';
const SEQUENCES = 2;
const EDITS = 10;
const MAX_CHANGE = 4;
const MODULUS = 2147483648;

function trees(output: string): string[] {
    return treeText(output)
        .split(/^(?=\(source_file )/m)
        .filter((tree) => tree.startsWith('(source_file'))
        .map((tree) => {
            let depth = 0;
            let end = 0;
            while (end < tree.length) {
                depth += tree[end] === '(' ? 1 : tree[end] === ')' ? -1 : 0;
                end++;
                if (depth === 0) {
                    break;
                }
            }
            return tree.slice(0, end).replace(/\s+/g, ' ');
        });
}

test('an edited fixture parses to the tree a fresh parse of the edited text gives', () => {
    let seed = 1;
    const random = (limit: number) => {
        seed = (seed * 1103515245 + 12345) % MODULUS;
        return Math.floor((seed / MODULUS) * limit);
    };
    const failures: string[] = [];
    for (const { grammar } of manifest.languages) {
        const directory = join(ROOT, '.build', 'incremental', grammar);
        emptyDir(directory);
        const edited: { label: string; tree: string }[] = [];
        const files: string[] = [];
        for (const fixture of fixtures(ROOT).filter((item) => item.grammars.includes(grammar))) {
            const original = readFileSync(join(ROOT, fixture.file), 'utf8');
            for (let sequence = 0; sequence < SEQUENCES; sequence++) {
                let text = original;
                const edits: string[] = [];
                for (let index = 0; index < EDITS; index++) {
                    const at = random(text.length + 1);
                    const removed = Math.min(random(MAX_CHANGE), text.length - at);
                    const inserted = Array.from(
                        { length: random(MAX_CHANGE) },
                        () => INSERTED[random(INSERTED.length)],
                    ).join('');
                    edits.push('--edits', `${at} ${removed} ${inserted}`);
                    text = text.slice(0, at) + inserted + text.slice(at + removed);
                }
                const parsed = trees(
                    run('tree-sitter', ['parse', ...languageArgs(grammar), fixture.file, ...edits])
                        .output,
                );
                assert.deepStrictEqual(parsed.length, 1, `${grammar} ${fixture.file}`);
                const file = join(directory, `${files.length}.s`);
                writeFileSync(file, text);
                files.push(file);
                edited.push({ label: `${fixture.file} sequence ${sequence}`, tree: parsed[0] });
            }
        }
        const fresh = trees(
            run('tree-sitter', ['parse', ...languageArgs(grammar), ...files]).output,
        );
        assert.deepStrictEqual(fresh.length, files.length, grammar);
        for (const [index, { label, tree }] of edited.entries()) {
            if (tree !== fresh[index]) {
                failures.push(`${grammar}: ${label}`);
            }
        }
    }
    assert.deepStrictEqual(failures, []);
});

const LINE_ENDS: Record<string, string[]> = {
    gas: ['a:', '1:', '"q":', 'L(a):', 'nop;', 'nop %%', 'a: ;', 'a: /* c */', 'a: b:', '.if X'],
    nasm: ['a:', '.a:', 'a', '%%a:', 'struc s\na:', 'struc s\n.a:', 'f(y):'],
};
const LINE_STARTS: Record<string, string[]> = {
    gas: ['#define X 1', '#include "x"', '#if X\nnop\n#endif', '# c', '/ c', '// c', '@ c', '; c'],
    nasm: ['; c', '%define X 1', '%if X\nnop\n%endif'],
};

test('a line joined to the line before it parses to the tree a fresh parse gives', async () => {
    const cases = manifest.languages.flatMap(({ grammar, syntax }) => {
        const directory = join(ROOT, '.build', 'line-joins', grammar);
        emptyDir(directory);
        return LINE_ENDS[syntax].flatMap((end) =>
            LINE_STARTS[syntax].flatMap((start) =>
                ['', '    '].map((indent) => ({ grammar, directory, end, line: indent + start }))
            )
        ).map((item, index) => {
            const { end, line } = item;
            const before = join(directory, `${index}-before.s`);
            const after = join(directory, `${index}-after.s`);
            writeFileSync(before, `${end}\n${line}\nnop\n`);
            writeFileSync(after, `${end}${line}\nnop\n`);
            return { ...item, before, after };
        });
    });
    const results = await inParallel(cases, async ({ grammar, before, after, end, line }) => {
        const args = ['parse', ...languageArgs(grammar)];
        const edited = await runAsync('tree-sitter', [
            ...args,
            before,
            '--edits',
            `${end.length} 1 `,
        ]);
        const fresh = await runAsync('tree-sitter', [...args, after]);
        const [fromEdit] = trees(edited.output);
        const [fromText] = trees(fresh.output);
        assert.ok(fromEdit !== undefined && fromText !== undefined, `${grammar}: ${edited.output}`);
        return {
            label: `${grammar}: ${JSON.stringify(end)} joined with ${JSON.stringify(line)}`,
            valid: !/\((ERROR|MISSING)/.test(fromText),
            same: fromEdit === fromText,
        };
    });
    const valid = results.filter((result) => result.valid);
    assert.ok(valid.length > 0);
    assert.deepStrictEqual(valid.filter(({ same }) => !same).map(({ label }) => label), []);
});

const TYPED: Record<string, { text: string; at: number; deleted: number; typed: string }[]> = {
    gas: [],
    nasm: [
        { text: '%%l db ', at: 7, deleted: 0, typed: ':' },
        { text: '%%l db\t0\n', at: 7, deleted: 2, typed: ':' },
    ],
};

test('a character typed into a line parses to the tree a fresh parse gives', async () => {
    const cases = manifest.languages.flatMap(({ grammar, syntax }) => {
        const directory = join(ROOT, '.build', 'typed-edits', grammar);
        emptyDir(directory);
        return TYPED[syntax].map((item, index) => {
            const before = join(directory, `${index}-before.s`);
            const after = join(directory, `${index}-after.s`);
            writeFileSync(before, item.text);
            writeFileSync(
                after,
                item.text.slice(0, item.at) + item.typed + item.text.slice(item.at + item.deleted),
            );
            return { grammar, before, after, ...item };
        });
    });
    assert.ok(cases.length > 0);
    const results = await inParallel(
        cases,
        async ({ grammar, before, after, at, deleted, typed, text }) => {
            const args = ['parse', ...languageArgs(grammar)];
            const edited = await runAsync('tree-sitter', [
                ...args,
                before,
                '--edits',
                `${at} ${deleted} ${typed}`,
            ]);
            const fresh = await runAsync('tree-sitter', [...args, after]);
            const [fromEdit] = trees(edited.output);
            const [fromText] = trees(fresh.output);
            assert.ok(
                fromEdit !== undefined && fromText !== undefined,
                `${grammar}: ${edited.output}`,
            );
            return fromEdit === fromText ? [] : [`${grammar}: ${JSON.stringify(text)} at ${at}`];
        },
    );
    assert.deepStrictEqual(results.flat(), []);
});
