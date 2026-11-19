export const BATCH = 1000;

export async function inBatches<T>(
  rows: readonly T[],
  write: (batch: T[]) => Promise<unknown>
): Promise<void> {
  for (let start = 0; start < rows.length; start += BATCH) {
    await write(rows.slice(start, start + BATCH));
  }
}
