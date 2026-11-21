import { describe, expect, it } from 'vitest';

import { tradePlayer } from '../tradeTestPlayers';
import { answerFor, tradeAnswer } from './tradeAnswer';

describe('tradeAnswer', () => {
  it('accepts when what it receives beats what it gives by the margin', () => {
    expect(tradeAnswer(111, 100)).toEqual({ accepts: true });
    expect(tradeAnswer(109, 100)).toEqual({ accepts: false, gap: 'close' });
  });

  it('calls a refusal close from 80% of the bar and far below it', () => {
    expect(tradeAnswer(89, 100)).toEqual({ accepts: false, gap: 'close' });
    expect(tradeAnswer(87, 100)).toEqual({ accepts: false, gap: 'far' });
  });

  it('accepts something for nothing and refuses nothing for something', () => {
    expect(tradeAnswer(10, 0)).toEqual({ accepts: true });
    expect(tradeAnswer(0, 10)).toEqual({ accepts: false, gap: 'far' });
    expect(tradeAnswer(0, 0)).toEqual({ accepts: false, gap: 'far' });
  });

  it('gives the same answer to the same trade', () => {
    const team = [tradePlayer('a', { position: 'WR', overall: 75 })];
    const received = [tradePlayer('x', { position: 'WR', overall: 85 })];
    const given = [tradePlayer('a', { position: 'WR', overall: 75 })];
    expect(answerFor(team, received, given, 1_000_000)).toEqual(
      answerFor(team, received, given, 1_000_000)
    );
    expect(answerFor(team, received, given, 1_000_000)).toEqual({ accepts: true });
    expect(answerFor(team, given, received, 1_000_000)).toEqual({ accepts: false, gap: 'far' });
  });
});
