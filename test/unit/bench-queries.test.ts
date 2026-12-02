// SPDX-License-Identifier: MIT

import { test } from 'bun:test';
import assert from 'node:assert/strict';

import { readQueryBench } from '../../scripts/bench-queries.ts';

test('the query bench output yields each query timing of each input', () => {
    const timings = readQueryBench(
        [
            'query highlights /work/.build/bench-queries/asm_auto-basics.s 567 106.2 107.0',
            'query textobjects /work/.build/bench-queries/asm_auto-basics.s 1000 667.1 1292.3',
            'query outline/file /work/.build/bench-queries/asm_auto-basics.s 1 20053.0 20053.0',
            '',
        ].join('\n'),
    );
    assert.deepStrictEqual(timings, [
        {
            query: 'highlights',
            file: '/work/.build/bench-queries/asm_auto-basics.s',
            samples: 567,
            median: 106.2,
            worst: 107,
        },
        {
            query: 'textobjects',
            file: '/work/.build/bench-queries/asm_auto-basics.s',
            samples: 1000,
            median: 667.1,
            worst: 1292.3,
        },
        {
            query: 'outline/file',
            file: '/work/.build/bench-queries/asm_auto-basics.s',
            samples: 1,
            median: 20053,
            worst: 20053,
        },
    ]);
});

test('query bench output without timings is refused', () => {
    assert.throws(() => readQueryBench('module 10\n'), /no query timings/);
});
