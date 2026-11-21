import { describe, expect, it } from 'vitest';

import { tradePlayer } from '../tradeTestPlayers';
import { refillStarters } from './refillStarters';

describe('refillStarters', () => {
  const left = tradePlayer('wr1', { position: 'WR', isStarter: true });

  it('promotes the best active non-starter at the position that lost a starter', () => {
    const after = [
      tradePlayer('wr2', { position: 'WR', overall: 70 }),
      tradePlayer('wr3', { position: 'WR', overall: 75 }),
      tradePlayer('wr4', { position: 'WR', overall: 90, status: 'practice_squad' }),
      tradePlayer('cb', { position: 'CB', overall: 95 }),
    ];
    expect(refillStarters(after, [left], [])).toEqual(['wr3']);
  });

  it('skips players who already start and fills two slots with two players', () => {
    const after = [
      tradePlayer('wr2', { position: 'WR', overall: 80, isStarter: true }),
      tradePlayer('wr3', { position: 'WR', overall: 75 }),
      tradePlayer('wr5', { position: 'WR', overall: 60 }),
    ];
    const second = tradePlayer('wr9', { position: 'WR', isStarter: true });
    expect(refillStarters(after, [left, second], [])).toEqual(['wr3', 'wr5']);
  });

  it('uses a received player only when nobody else plays there', () => {
    const after = [
      tradePlayer('new', { position: 'WR', overall: 99 }),
      tradePlayer('old', { position: 'WR', overall: 60 }),
    ];
    expect(refillStarters(after, [left], ['new'])).toEqual(['old']);
    expect(refillStarters([after[0]!], [left], ['new'])).toEqual(['new']);
  });

  it('leaves the slot empty when the position has nobody', () => {
    expect(refillStarters([], [left], [])).toEqual([]);
  });
});
