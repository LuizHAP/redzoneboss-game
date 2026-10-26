import { describe, it, expect, vi, beforeEach } from 'vitest';

import { recalculateSeason } from './recalculateSeason';
import type { CompletedGameRecord, RecalculateSeasonDeps } from '../recordGameResult/types';

function createDeps(completedGames: CompletedGameRecord[]) {
  const recordStore = {
    applyTeamRecordDelta: vi.fn(async () => undefined),
    resetSeason: vi.fn(async () => undefined),
    listCompletedGames: vi.fn(async () => completedGames),
  };
  const deps: RecalculateSeasonDeps = { recordStore };
  return { deps, recordStore };
}

describe('recalculateSeason', () => {
  beforeEach(() => vi.clearAllMocks());

  it('resets the season before replaying any games', async () => {
    const { deps, recordStore } = createDeps([]);
    await recalculateSeason(deps, 's1');

    expect(recordStore.resetSeason).toHaveBeenCalledWith('s1');
    expect(recordStore.applyTeamRecordDelta).not.toHaveBeenCalled();
  });

  it('resets first, then replays — reset must run before deltas', async () => {
    const order: string[] = [];
    const { deps, recordStore } = createDeps([
      { homeTeamId: 'a', awayTeamId: 'b', homeScore: 21, awayScore: 14 },
    ]);
    recordStore.resetSeason.mockImplementation(async () => {
      order.push('reset');
    });
    recordStore.applyTeamRecordDelta.mockImplementation(async () => {
      order.push('delta');
    });

    await recalculateSeason(deps, 's1');
    expect(order[0]).toBe('reset');
    expect(order.slice(1)).toEqual(['delta', 'delta']);
  });

  it('replays each completed game through the same record math (2 deltas per game)', async () => {
    const { deps, recordStore } = createDeps([
      { homeTeamId: 'a', awayTeamId: 'b', homeScore: 21, awayScore: 14 },
      { homeTeamId: 'c', awayTeamId: 'd', homeScore: 10, awayScore: 10 },
    ]);

    await recalculateSeason(deps, 's1');

    expect(recordStore.applyTeamRecordDelta).toHaveBeenCalledTimes(4);
    // game 1: home a wins
    expect(recordStore.applyTeamRecordDelta).toHaveBeenNthCalledWith(1, 's1', {
      teamId: 'a',
      wins: 1,
      losses: 0,
      ties: 0,
      pointsFor: 21,
      pointsAgainst: 14,
    });
    // game 2: tie
    expect(recordStore.applyTeamRecordDelta).toHaveBeenNthCalledWith(3, 's1', {
      teamId: 'c',
      wins: 0,
      losses: 0,
      ties: 1,
      pointsFor: 10,
      pointsAgainst: 10,
    });
  });

  it('replays the regular season only, leaving playoff games out of the records', async () => {
    const { deps, recordStore } = createDeps([
      { homeTeamId: 'a', awayTeamId: 'b', homeScore: 21, awayScore: 14, playoffRound: null },
      { homeTeamId: 'a', awayTeamId: 'b', homeScore: 30, awayScore: 3, playoffRound: 'wild_card' },
    ]);
    await recalculateSeason(deps, 's1');

    expect(recordStore.applyTeamRecordDelta).toHaveBeenCalledTimes(2);
    expect(recordStore.applyTeamRecordDelta).toHaveBeenCalledWith(
      's1',
      expect.objectContaining({ teamId: 'a', pointsFor: 21 })
    );
  });
});
