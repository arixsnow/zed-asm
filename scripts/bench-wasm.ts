// SPDX-License-Identifier: MIT

import { join } from 'node:path';

import { RUNS, writeBenchFiles } from './bench.ts';
import { ROOT } from './lib/files.ts';
import { buildLibrary, runOrThrow } from './lib/grammars.ts';
import { manifest } from './lib/manifest.ts';
import { usage } from './lib/report.ts';
import { wasmArgs } from './lib/wasm.ts';

export interface WasmInput {
    file: string;
    bytes: number;
    wasmParse: number;
    nativeParse: number;
    wasmEdit: number;
    nativeEdit: number;
}

export interface WasmBench {
    module: number;
    compile: number;
    inputs: WasmInput[];
}

const MODULE = /^module (\d+)$/m;
const COMPILE = /^compile ([\d.]+)$/m;
const INPUT = /^input (\S+) (\d+) ([\d.]+) ([\d.]+) ([\d.]+) ([\d.]+)$/gm;

export function readWasmBench(output: string): WasmBench {
    const module = MODULE.exec(output);
    const compile = COMPILE.exec(output);
    if (module === null || compile === null) {
        throw new Error(`wasm-bench printed no module size or compile time:\n${output}`);
    }
    const inputs = [...output.matchAll(INPUT)].map(([, file, ...numbers]) => {
        const [bytes, wasmParse, nativeParse, wasmEdit, nativeEdit] = numbers.map(Number);
        return { file, bytes, wasmParse, nativeParse, wasmEdit, nativeEdit };
    });
    if (inputs.length === 0) {
        throw new Error(`wasm-bench printed no input timings:\n${output}`);
    }
    return { module: Number(module[1]), compile: Number(compile[1]), inputs };
}

function column(text: string | number, width: number): string {
    return String(text).padStart(width);
}

function main(args: string[]): number {
    const invalid = usage('bench-wasm.ts', args);
    if (invalid !== undefined) {
        return invalid;
    }
    const directory = join(ROOT, '.build', 'bench-wasm');
    console.log(
        `${'grammar'.padEnd(14)}${'input'.padEnd(9)}${column('bytes', 8)}${column('module', 8)}` +
            `${column('compile', 9)}${column('wasm', 8)}${column('native', 8)}${
                column('ratio', 7)
            }` +
            `${column('wasm edit', 11)}${column('native edit', 13)}`,
    );
    for (const language of manifest.languages) {
        const { grammar } = language;
        const files = writeBenchFiles(language, directory);
        const module = join(directory, `${grammar}.wasm`);
        runOrThrow('clang', wasmArgs(grammar, module));
        const output = runOrThrow('wasm-bench', [
            grammar,
            module,
            buildLibrary(grammar),
            String(RUNS),
            ...files.map(({ file }) => file),
        ]);
        const { module: size, compile, inputs } = readWasmBench(output);
        for (const [index, input] of inputs.entries()) {
            console.log(
                `${grammar.padEnd(14)}${files[index].name.padEnd(9)}${column(input.bytes, 8)}` +
                    `${column((size / 1048576).toFixed(2), 8)}${column(compile.toFixed(1), 9)}` +
                    `${column(input.wasmParse.toFixed(1), 8)}` +
                    `${column(input.nativeParse.toFixed(1), 8)}` +
                    `${column((input.wasmParse / input.nativeParse).toFixed(2), 7)}` +
                    `${column(input.wasmEdit.toFixed(2), 11)}` +
                    `${column(input.nativeEdit.toFixed(2), 13)}`,
            );
        }
    }
    return 0;
}

if (import.meta.main) {
    process.exitCode = main(process.argv.slice(2));
}
