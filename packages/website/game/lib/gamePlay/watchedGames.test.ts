import { describe, expect, it } from 'vitest';

import { isWatched, watchGame } from './watchedGames';

describe('watched games', () => {
  it('is watched from the mark until the unmark', () => {
    const stop = watchGame('g1');

    expect(isWatched('g1')).toBe(true);
    expect(isWatched('g2')).toBe(false);
    stop();
    expect(isWatched('g1')).toBe(false);
  });
});
