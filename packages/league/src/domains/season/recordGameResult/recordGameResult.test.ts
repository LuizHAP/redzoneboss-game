import { describe, it, expect, vi, beforeEach } from 'vitest';

import { recordGameResult } from './recordGameResult';
import type { RecordGameResultDeps, RecordGameResultInput } from './types';

function createDeps(status: string | null, claimed = true) {
  const gameStore = {
    getStatus: vi.fn(
      async (): Promise<{ status: string; playoffRound?: string | null } | null> =>
        status === null ? null : { status }
    ),
    markCompleted: vi.fn(async () => claimed),
  };
  const recordStore = {
    applyTeamRecordDelta: vi.fn(async () => undefined),
  };
  const playerStatsStore = {
    incrementGamesPlayed: vi.fn(async () => undefined),
    addSeasonStats: vi.fn(async () => undefined),
  };
  const deps: RecordGameResultDeps = { gameStore, recordStore, playerStatsStore };
  return { deps, gameStore, recordStore, playerStatsStore };
}

const baseInput: RecordGameResultInput = {
  gameId: 'g1',
  seasonId: 's1',
  homeTeamId: 'home',
  awayTeamId: 'away',
  finalScore: { home: 27, away: 20 },
};

describe('recordGameResult', () => {
  beforeEach(() => vi.clearAllMocks());

  it('returns not_found and writes nothing when the game does not exist', async () => {
    const { deps, gameStore, recordStore } = createDeps(null);
    const outcome = await recordGameResult(deps, baseInput);

    expect(outcome).toEqual({ recorded: false, reason: 'not_found' });
    expect(gameStore.markCompleted).not.toHaveBeenCalled();
    expect(recordStore.applyTeamRecordDelta).not.toHaveBeenCalled();
  });

  it('is idempotent: skips a game already completed without writing anything', async () => {
    const { deps, gameStore, recordStore, playerStatsStore } = createDeps('completed');
    const outcome = await recordGameResult(deps, baseInput);

    expect(outcome).toEqual({ recorded: false, reason: 'already_completed' });
    expect(gameStore.markCompleted).not.toHaveBeenCalled();
    expect(recordStore.applyTeamRecordDelta).not.toHaveBeenCalled();
    expect(playerStatsStore.incrementGamesPlayed).not.toHaveBeenCalled();
  });

  it('writes nothing more when another caller completes the game first', async () => {
    const { deps, recordStore, playerStatsStore } = createDeps('in_progress', false);
    const outcome = await recordGameResult(deps, {
      ...baseInput,
      playerSeasonUpdates: [{ playerId: 'qb', updates: { passingYards: 300 } }],
    });

    expect(outcome).toEqual({ recorded: false, reason: 'already_completed' });
    expect(recordStore.applyTeamRecordDelta).not.toHaveBeenCalled();
    expect(playerStatsStore.incrementGamesPlayed).not.toHaveBeenCalled();
  });

  it('marks the game completed and applies both team record deltas', async () => {
    const { deps, gameStore, recordStore } = createDeps('in_progress');
    const outcome = await recordGameResult(deps, {
      ...baseInput,
      extraGameFields: { quarter: 4, timeRemaining: '0:00' },
    });

    expect(outcome).toEqual({ recorded: true });
    expect(gameStore.markCompleted).toHaveBeenCalledWith(
      'g1',
      { home: 27, away: 20 },
      { quarter: 4, timeRemaining: '0:00' }
    );
    expect(recordStore.applyTeamRecordDelta).toHaveBeenCalledTimes(2);
    expect(recordStore.applyTeamRecordDelta).toHaveBeenNthCalledWith(1, 's1', {
      teamId: 'home',
      wins: 1,
      losses: 0,
      ties: 0,
      pointsFor: 27,
      pointsAgainst: 20,
    });
    expect(recordStore.applyTeamRecordDelta).toHaveBeenNthCalledWith(2, 's1', {
      teamId: 'away',
      wins: 0,
      losses: 1,
      ties: 0,
      pointsFor: 20,
      pointsAgainst: 27,
    });
  });

  it('bumps gamesPlayed once per unique player and adds only non-empty stat sets', async () => {
    const { deps, playerStatsStore } = createDeps('scheduled');
    await recordGameResult(deps, {
      ...baseInput,
      playerSeasonUpdates: [
        { playerId: 'qb', updates: { passingYards: 300 } },
        { playerId: 'wr', updates: { receivingYards: 90 } },
        { playerId: 'ol', updates: {} }, // appeared but recorded nothing
      ],
    });

    // gamesPlayed for every player who appeared (including the empty-stat lineman)
    expect(playerStatsStore.incrementGamesPlayed).toHaveBeenCalledTimes(3);
    expect(playerStatsStore.incrementGamesPlayed).toHaveBeenCalledWith('ol', 's1');
    // stat totals only for players with actual increments
    expect(playerStatsStore.addSeasonStats).toHaveBeenCalledTimes(2);
    expect(playerStatsStore.addSeasonStats).toHaveBeenCalledWith('qb', 's1', { passingYards: 300 });
    expect(playerStatsStore.addSeasonStats).toHaveBeenCalledWith('wr', 's1', {
      receivingYards: 90,
    });
  });

  it('increments gamesPlayed only once for a player appearing twice in the list', async () => {
    const { deps, playerStatsStore } = createDeps('scheduled');
    await recordGameResult(deps, {
      ...baseInput,
      playerSeasonUpdates: [
        { playerId: 'qb', updates: { passingYards: 100 } },
        { playerId: 'qb', updates: { rushingYards: 10 } },
      ],
    });
    expect(playerStatsStore.incrementGamesPlayed).toHaveBeenCalledTimes(1);
    expect(playerStatsStore.addSeasonStats).toHaveBeenCalledTimes(2);
  });

  it('records team deltas even when no player updates are supplied (live path)', async () => {
    const { deps, recordStore, playerStatsStore } = createDeps('in_progress');
    const outcome = await recordGameResult(deps, baseInput);

    expect(outcome).toEqual({ recorded: true });
    expect(recordStore.applyTeamRecordDelta).toHaveBeenCalledTimes(2);
    expect(playerStatsStore.incrementGamesPlayed).not.toHaveBeenCalled();
    expect(playerStatsStore.addSeasonStats).not.toHaveBeenCalled();
  });

  it('completes a playoff game without adding it to the season records or player totals', async () => {
    const { deps, gameStore, recordStore, playerStatsStore } = createDeps('in_progress');
    gameStore.getStatus.mockResolvedValue({ status: 'in_progress', playoffRound: 'wild_card' });

    const outcome = await recordGameResult(deps, {
      ...baseInput,
      playerSeasonUpdates: [{ playerId: 'qb', updates: { passingYards: 300 } }],
    });

    expect(outcome).toEqual({ recorded: true });
    expect(gameStore.markCompleted).toHaveBeenCalledWith('g1', { home: 27, away: 20 }, undefined);
    expect(recordStore.applyTeamRecordDelta).not.toHaveBeenCalled();
    expect(playerStatsStore.incrementGamesPlayed).not.toHaveBeenCalled();
    expect(playerStatsStore.addSeasonStats).not.toHaveBeenCalled();
  });
});
