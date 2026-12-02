// SPDX-License-Identifier: MIT

import { join } from 'node:path';

import { RUNS, writeBenchFiles } from './bench.ts';
import { ROOT } from './lib/files.ts';
import { buildLibrary, runOrThrow } from './lib/grammars.ts';
import { manifest } from './lib/manifest.ts';
import { usage } from './lib/report.ts';

export interface QueryTiming {
    query: string;
    file: string;
    samples: number;
    median: number;
    worst: number;
}

const QUERY = /^query (\S+) (\S+) (\d+) ([\d.]+) ([\d.]+)$/gm;

export function readQueryBench(output: string): QueryTiming[] {
    const timings = [...output.matchAll(QUERY)].map(([, query, file, ...numbers]) => {
        const [samples, median, worst] = numbers.map(Number);
        return { query, file, samples, median, worst };
    });
    if (timings.length === 0) {
        throw new Error(`wasm-bench printed no query timings:\n${output}`);
    }
    return timings;
}

function column(text: string | number, width: number): string {
    return String(text).padStart(width);
}

function main(args: string[]): number {
    const invalid = usage('bench-queries.ts', args);
    if (invalid !== undefined) {
        return invalid;
    }
    const directory = join(ROOT, '.build', 'bench-queries');
    console.log(
        `${'grammar'.padEnd(14)}${'input'.padEnd(9)}${'query'.padEnd(18)}${column('samples', 8)}` +
            `${column('median us', 11)}${column('worst us', 10)}`,
    );
    for (const language of manifest.languages) {
        const { grammar } = language;
        const files = writeBenchFiles(language, directory);
        const output = runOrThrow('wasm-bench', [
            'queries',
            grammar,
            buildLibrary(grammar),
            String(RUNS),
            join(ROOT, 'languages', language.dir),
            ...files.map(({ file }) => file),
        ]);
        for (const timing of readQueryBench(output)) {
            const input = files.find(({ file }) => file === timing.file)?.name ?? timing.file;
            console.log(
                `${grammar.padEnd(14)}${input.padEnd(9)}${timing.query.padEnd(18)}` +
                    `${column(timing.samples, 8)}${column(timing.median.toFixed(1), 11)}` +
                    `${column(timing.worst.toFixed(1), 10)}`,
            );
        }
    }
    return 0;
}

if (import.meta.main) {
    process.exitCode = main(process.argv.slice(2));
}
