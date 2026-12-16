// SPDX-License-Identifier: MIT

import { availableParallelism } from 'node:os';

export async function inParallel<T, R>(
    items: T[],
    work: (item: T) => Promise<R>,
    workers = availableParallelism(),
): Promise<R[]> {
    const results: R[] = Array.from({ length: items.length });
    let next = 0;
    async function takeItems(): Promise<void> {
        while (next < items.length) {
            const index = next++;
            results[index] = await work(items[index]);
        }
    }
    await Promise.all(Array.from({ length: Math.min(workers, items.length) }, takeItems));
    return results;
}
