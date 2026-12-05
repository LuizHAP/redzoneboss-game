import { describe, expect, it } from 'vitest';

import { regulationQuartersOf } from './regulationQuarters';
import { createWorker } from './workerUtils';

describe('regulationQuartersOf', () => {
  it('is four for a worker that sets nothing', () => {
    expect(regulationQuartersOf(createWorker('game', 'a', 'b', 's', 1))).toBe(4);
  });

  it('is what the worker sets', () => {
    const worker = { ...createWorker('game', 'a', 'b', 's', 1), regulationQuarters: 1 };

    expect(regulationQuartersOf(worker)).toBe(1);
  });
});
