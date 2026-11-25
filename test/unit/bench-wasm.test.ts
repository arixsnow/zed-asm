// SPDX-License-Identifier: MIT

import { test } from 'bun:test';
import assert from 'node:assert/strict';

import { readWasmBench } from '../../scripts/bench-wasm.ts';

test('the wasm bench output yields the module size, compile time and each input', () => {
    const bench = readWasmBench(
        [
            'module 1782345',
            'compile 412.250',
            'input /work/.build/bench-wasm/asm_auto-basics.s 600120 98.500 58.100 3.200 2.050',
            'input /work/.build/bench-wasm/asm_auto-fixtures.s 600400 140.000 89.000 2.100 1.300',
            '',
        ].join('\n'),
    );
    assert.deepStrictEqual(bench.module, 1782345);
    assert.deepStrictEqual(bench.compile, 412.25);
    assert.deepStrictEqual(bench.inputs.length, 2);
    assert.deepStrictEqual(bench.inputs[0], {
        file: '/work/.build/bench-wasm/asm_auto-basics.s',
        bytes: 600120,
        wasmParse: 98.5,
        nativeParse: 58.1,
        wasmEdit: 3.2,
        nativeEdit: 2.05,
    });
});

test('wasm bench output without a compile time or inputs is refused', () => {
    assert.throws(() => readWasmBench('module 10\n'), /no module size or compile time/);
    assert.throws(() => readWasmBench('module 10\ncompile 1.0\n'), /no input timings/);
});
