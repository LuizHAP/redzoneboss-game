import { createRandomGenerator } from '@endzone/engine/randomGenerator';
import { describe, expect, it } from 'vitest';

import { liveKickFollowUpSketch } from './liveKickFollowUpSketch';
import { liveKickSnapSketch } from './liveKickSketch';
import type { BackgroundGameWorker, PlayResult } from './types';
import { kickTestRoster } from '../../domains/playSketch/kickTestRoster';

const worker = () =>
  ({
    gameId: 'game-1',
    playCount: 3,
    possession: 'home',
    yardLine: 40,
    rng: createRandomGenerator(99),
    sharedHomeRoster: kickTestRoster('tb'),
    sharedAwayRoster: kickTestRoster('atl'),
    followUps: [],
  }) as unknown as BackgroundGameWorker;

const punt = {
  yards: -37,
  result: 'punt',
  points: 0,
  description: '',
  timeElapsed: 10,
  nextYardLine: 23,
  kickYards: 45,
  returnYards: 8,
  punt: { isTouchback: false, isFairCatch: false, isReturnTouchdown: false },
} as PlayResult;
const goal = {
  result: 'field_goal',
  sharedOutcome: { result: 'field_goal_good', primaryPlayerId: 'tb-k' },
} as unknown as PlayResult;

describe('laying a kick out', () => {
  it('leaves the game generator where it was', () => {
    const sketched = worker();
    const untouched = worker();
    const teams = { kicking: 'home', receiving: 'away' } as const;

    expect(liveKickSnapSketch(sketched, 'punt', punt)).not.toBeNull();
    expect(liveKickSnapSketch(sketched, 'field_goal', goal)).not.toBeNull();
    expect(
      liveKickFollowUpSketch(
        sketched,
        {
          kind: 'kickoff',
          kickDistance: 62,
          isTouchback: false,
          isReturnTouchdown: false,
          startingYardLine: 27,
        },
        teams
      )
    ).not.toBeNull();
    expect(
      liveKickFollowUpSketch(sketched, { kind: 'extra_point', los: 85, result: 'good' }, teams)
    ).not.toBeNull();

    const next = (w: BackgroundGameWorker) => [w.rng.next(), w.rng.next(), w.rng.next()];
    expect(next(sketched)).toEqual(next(untouched));
  });
});
