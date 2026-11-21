import { describe, expect, it } from 'vitest';

import { liveSketch } from './liveSketch';
import type { BackgroundGameWorker, PlayResult } from './types';
import { sketchTestRoster } from '../../domains/playSketch/sketchTestRoster';

function worker(playCount: number, rosters = true): BackgroundGameWorker {
  return {
    gameId: 'game-1',
    playCount,
    possession: 'home',
    yardLine: 40,
    down: 1,
    distance: 10,
    ...(rosters
      ? { sharedHomeRoster: sketchTestRoster('tb'), sharedAwayRoster: sketchTestRoster('atl') }
      : {}),
  } as unknown as BackgroundGameWorker;
}

const run = {
  sharedOutcome: {
    playType: 'run',
    result: 'rush',
    yardsGained: 5,
    isFirstDown: false,
    isTurnover: false,
    isScoring: false,
    runSide: 'left',
    primaryPlayerId: 'tb-rb1',
    defensivePlayerId: 'atl-mlb',
    description: '',
    timeElapsed: 30,
  },
} as unknown as PlayResult;

describe('liveSketch', () => {
  it('lays the live snap out from the offense that has the ball', () => {
    const sketch = liveSketch(worker(12), 'run', run)!;
    expect(
      sketch.players.filter((p) => p.side === 'offense').every((p) => p.id.startsWith('tb-'))
    ).toBe(true);
    expect(sketch.ball[sketch.ball.length - 1]![1]).toBe(45);
  });

  it('draws the same snap the same way and another snap from its own seed', () => {
    expect(liveSketch(worker(12), 'run', run)).toEqual(liveSketch(worker(12), 'run', run));
    expect(liveSketch(worker(13), 'run', run)).not.toEqual(liveSketch(worker(12), 'run', run));
  });

  it('has no sketch without the engine outcome or the rosters', () => {
    expect(liveSketch(worker(12, false), 'run', run)).toBeNull();
    expect(liveSketch(worker(12), 'run', {} as PlayResult)).toBeNull();
  });
});
