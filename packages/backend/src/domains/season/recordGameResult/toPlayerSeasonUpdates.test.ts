import type { PlayerGameStats } from '@endzone/shared/types/simulation';
import { describe, it, expect } from 'vitest';

import { toPlayerSeasonUpdates } from './toPlayerSeasonUpdates';

function zeroStats(overrides: Partial<PlayerGameStats> = {}): PlayerGameStats {
  return {
    playerId: 'p1',
    gameId: 'g1',
    passAttempts: 0,
    passCompletions: 0,
    passingYards: 0,
    passingTouchdowns: 0,
    interceptions: 0,
    sacks: 0,
    rushAttempts: 0,
    rushingYards: 0,
    rushingTouchdowns: 0,
    fumbles: 0,
    fumblesLost: 0,
    targets: 0,
    receptions: 0,
    receivingYards: 0,
    receivingTouchdowns: 0,
    tackles: 0,
    assistedTackles: 0,
    tacklesForLoss: 0,
    sacksRecorded: 0,
    passDeflections: 0,
    interceptionsCaught: 0,
    forcedFumbles: 0,
    fumbleRecoveries: 0,
    fieldGoalsMade: 0,
    fieldGoalsAttempted: 0,
    extraPointsMade: 0,
    extraPointsAttempted: 0,
    punts: 0,
    puntYards: 0,
    ...overrides,
  };
}

describe('toPlayerSeasonUpdates', () => {
  it('returns an empty object when the player did nothing (all zero)', () => {
    expect(toPlayerSeasonUpdates(zeroStats())).toEqual({});
  });

  it('maps passing stats to their season columns', () => {
    const updates = toPlayerSeasonUpdates(
      zeroStats({
        passingYards: 312,
        passingTouchdowns: 3,
        interceptions: 1,
        passCompletions: 24,
        passAttempts: 35,
      })
    );
    expect(updates).toEqual({
      passingYards: 312,
      passingTouchdowns: 3,
      interceptions: 1,
      completions: 24,
      attempts: 35,
    });
  });

  it('maps rushing and receiving stats (rushAttempts→carries, receptions/targets)', () => {
    const updates = toPlayerSeasonUpdates(
      zeroStats({
        rushingYards: 88,
        rushingTouchdowns: 1,
        rushAttempts: 17,
        receivingYards: 40,
        receivingTouchdowns: 1,
        receptions: 4,
        targets: 6,
      })
    );
    expect(updates).toMatchObject({
      rushingYards: 88,
      rushingTouchdowns: 1,
      carries: 17,
      receivingYards: 40,
      receivingTouchdowns: 1,
      receptions: 4,
      targets: 6,
    });
  });

  it('maps defensive stats (sacksRecorded→sacks, interceptionsCaught→defensiveInterceptions)', () => {
    const updates = toPlayerSeasonUpdates(
      zeroStats({
        tackles: 9,
        sacksRecorded: 2,
        forcedFumbles: 1,
        interceptionsCaught: 1,
      })
    );
    expect(updates).toEqual({
      tackles: 9,
      sacks: 2,
      forcedFumbles: 1,
      defensiveInterceptions: 1,
    });
  });

  it('maps kicking stats', () => {
    const updates = toPlayerSeasonUpdates(
      zeroStats({
        fieldGoalsMade: 3,
        fieldGoalsAttempted: 4,
        extraPointsMade: 2,
        extraPointsAttempted: 2,
      })
    );
    expect(updates).toEqual({
      fieldGoalsMade: 3,
      fieldGoalsAttempted: 4,
      extraPointsMade: 2,
      extraPointsAttempted: 2,
    });
  });

  it('skips zero-valued fields while keeping non-zero ones', () => {
    const updates = toPlayerSeasonUpdates(zeroStats({ passingYards: 0, rushingYards: 55 }));
    expect(updates).toEqual({ rushingYards: 55 });
    expect(updates).not.toHaveProperty('passingYards');
  });
});
