import { describe, expect, it } from 'vitest';

import { liveKickSnapSketch } from './liveKickSketch';
import { playPathOf } from './playPath';
import type { BackgroundGameWorker, PlayResult } from './types';
import { kickTestRoster } from '../../domains/playSketch/kickTestRoster';
import { positionAt } from '../../domains/playSketch/sketchKeys';

function worker(playCount: number, over: Partial<BackgroundGameWorker> = {}) {
  return {
    gameId: 'game-1',
    playCount,
    possession: 'home',
    yardLine: 40,
    down: 4,
    distance: 6,
    sharedHomeRoster: kickTestRoster('tb'),
    sharedAwayRoster: kickTestRoster('atl'),
    ...over,
  } as unknown as BackgroundGameWorker;
}

const punt = (over: Partial<PlayResult> = {}): PlayResult => ({
  yards: -37,
  result: 'punt',
  points: 0,
  description: '',
  timeElapsed: 10,
  nextYardLine: 23,
  kickYards: 45,
  returnYards: 8,
  playerId: 'tb-p',
  punt: { isTouchback: false, isFairCatch: false, isReturnTouchdown: false },
  ...over,
});

const fieldGoal = (result: string, over: Record<string, unknown> = {}): PlayResult =>
  ({
    yards: 0,
    result: result === 'field_goal_good' ? 'field_goal' : 'missed',
    points: 0,
    description: '',
    timeElapsed: 5,
    sharedOutcome: {
      playType: 'field_goal',
      result,
      primaryPlayerId: 'tb-k',
      kickYards: 37,
      ...over,
    },
  }) as unknown as PlayResult;

describe('liveKickSnapSketch', () => {
  it('lays a punt out from the offense that has the ball', () => {
    const sketch = liveKickSnapSketch(worker(12), 'punt', punt())!;
    expect(sketch.formation).toBe('punt');
    expect(
      sketch.players.filter((p) => p.side === 'offense').every((p) => p.id.startsWith('tb-'))
    ).toBe(true);
    expect(sketch.named[0]!.id).toBe('tb-p');
  });

  it('lays a field goal out from the away team when it has the ball', () => {
    const sketch = liveKickSnapSketch(
      worker(12, { possession: 'away', yardLine: 70 }),
      'field_goal',
      fieldGoal('field_goal_good', { primaryPlayerId: 'atl-k' })
    )!;
    expect(sketch.formation).toBe('field_goal');
    expect(sketch.hotId).toBe('atl-k');
    expect(
      sketch.players.filter((p) => p.side === 'offense').every((p) => p.id.startsWith('atl-'))
    ).toBe(true);
  });

  it('lands and ends a punt where the play path draws it', () => {
    for (const over of [
      {},
      { returnYards: 0, nextYardLine: 15 },
      {
        returnYards: 85,
        nextYardLine: 0,
        punt: { isTouchback: false, isFairCatch: false, isReturnTouchdown: true },
      },
    ]) {
      const result = punt(over);
      const sketch = liveKickSnapSketch(worker(12), 'punt', result)!;
      const path = playPathOf({
        playType: 'punt',
        result: result.result,
        yardLine: 40,
        yardsGained: result.yards,
        isScoring: result.points > 0,
        kickYards: result.kickYards!,
        returnYards: result.returnYards!,
      })!;
      const kick = path.segments[0]!;
      const last = path.segments.at(-1)!;
      expect(positionAt(sketch.ball, sketch.air![1]).x).toBeCloseTo(kick.to, 1);
      expect(positionAt(sketch.ball, sketch.endT).x).toBeCloseTo(last.to, 1);
    }
  });

  it('ends a field goal on the end line and a block at the line, as the play path does', () => {
    for (const [result, blocked] of [
      ['field_goal_good', false],
      ['field_goal_blocked', true],
    ] as const) {
      const sketch = liveKickSnapSketch(
        worker(12, { yardLine: 80 }),
        'field_goal',
        fieldGoal(result)
      )!;
      const path = playPathOf({
        playType: 'field_goal',
        result: 'x',
        yardLine: 80,
        yardsGained: 0,
        isScoring: false,
        blocked,
      })!;
      expect(positionAt(sketch.ball, sketch.air![1]).x).toBe(path.segments[0]!.to);
    }
  });

  it('has no sketch without rosters, the engine result or a kick', () => {
    expect(
      liveKickSnapSketch(
        worker(12, { sharedHomeRoster: undefined } as unknown as Partial<BackgroundGameWorker>),
        'punt',
        punt()
      )
    ).toBeNull();
    expect(
      liveKickSnapSketch(worker(12), 'punt', {
        ...punt(),
        punt: undefined,
      } as unknown as PlayResult)
    ).toBeNull();
    expect(liveKickSnapSketch(worker(12), 'field_goal', {} as PlayResult)).toBeNull();
    expect(liveKickSnapSketch(worker(12), 'run', punt())).toBeNull();
  });

  it('draws the same play count the same way and another its own', () => {
    const a = liveKickSnapSketch(worker(12), 'punt', punt());
    expect(liveKickSnapSketch(worker(12), 'punt', punt())).toEqual(a);
    expect(liveKickSnapSketch(worker(13), 'punt', punt())).not.toEqual(a);
  });
});
