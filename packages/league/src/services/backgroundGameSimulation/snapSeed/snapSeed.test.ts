import { describe, expect, it } from 'vitest';

import { seedFromGameId, seedOf } from './snapSeed';

describe('snap seeds', () => {
  it('gives a game the same seed every time', () => {
    expect(seedFromGameId('game-1')).toBe(seedFromGameId('game-1'));
    expect(seedFromGameId('game-1')).not.toBe(seedFromGameId('game-2'));
  });

  it('gives each change of a game its own seed, the same on every server', () => {
    expect(seedOf('game-1', 7)).toBe(seedOf('game-1', 7));
    expect(seedOf('game-1', 7)).not.toBe(seedOf('game-1', 8));
    expect(seedOf('game-1', 7)).not.toBe(seedOf('game-2', 7));
    expect(seedOf('game-1', 0)).not.toBe(seedFromGameId('game-1'));
  });

  it("keeps today's seed for variation 0 and gives each other variation its own", () => {
    expect(seedOf('game-1', 7)).toBe(337079863);
    expect(seedOf('game-1', 7, 0)).toBe(seedFromGameId('game-1#7'));
    expect(seedOf('game-1', 7, 0)).toBe(seedOf('game-1', 7));

    const first = seedOf('game-1', 7, 1);
    const second = seedOf('game-1', 7, 2);
    expect(first).not.toBe(seedOf('game-1', 7));
    expect(second).not.toBe(seedOf('game-1', 7));
    expect(first).not.toBe(second);
  });
});
