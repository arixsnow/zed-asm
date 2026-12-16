// SPDX-License-Identifier: MIT

import { test } from 'bun:test';
import assert from 'node:assert/strict';

import { inParallel } from '../../scripts/lib/parallel.ts';

const pause = (milliseconds: number) =>
    new Promise<void>((resolve) => {
        setTimeout(resolve, milliseconds);
    });

test('inParallel keeps the order of the items, whatever finishes first', async () => {
    const results = await inParallel([30, 1, 15], async (milliseconds) => {
        await pause(milliseconds);
        return `${milliseconds}`;
    }, 3);
    assert.deepStrictEqual(results, ['30', '1', '15']);
    assert.deepStrictEqual(await inParallel([], () => Promise.resolve(1)), []);
});

test('inParallel runs no more than the given number at once', async () => {
    let running = 0;
    let most = 0;
    await inParallel(Array.from({ length: 12 }, (_, index) => index), async () => {
        running++;
        most = Math.max(most, running);
        await pause(2);
        running--;
    }, 4);
    assert.deepStrictEqual(most, 4);
});

test('inParallel fails when one item fails', async () => {
    await assert.rejects(
        inParallel(
            [1, 2, 3],
            (item) => item === 2 ? Promise.reject(new Error('item 2')) : Promise.resolve(item),
        ),
        /item 2/,
    );
});
