import { games, seasons, teamStats } from '@endzone/database/schema/schema';
import { DrizzleSeasonRepository } from '@endzone/league/repositories/season/drizzleSeasonRepository';
import { and, eq } from 'drizzle-orm';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { advanceWeek, resetSeason } from './scheduleController';

import type { Database } from '@/db/connection';
import { initTestDatabase } from '@/tests/testDatabase';

type Handler = typeof advanceWeek;

function call(handler: Handler, seasonId: string) {
  const req = { body: { seasonId } } as unknown as Parameters<Handler>[0];
  const res = { status: () => res, json: () => res } as unknown as Parameters<Handler>[1];
  return handler(req, res);
}

describe('a season change that fails on its last write', () => {
  let db: Database;
  let seasonId: string;
  let teamId: string;

  const seasonRow = async () =>
    (await db.select().from(seasons).where(eq(seasons.id, seasonId)))[0]!;
  const winsOf = async () =>
    (
      await db
        .select({ wins: teamStats.wins })
        .from(teamStats)
        .where(and(eq(teamStats.teamId, teamId), eq(teamStats.seasonId, seasonId)))
    )[0]!.wins;
  const gameIds = async () =>
    (await db.select({ id: games.id }).from(games).where(eq(games.seasonId, seasonId)))
      .map((game) => game.id)
      .sort();

  beforeEach(async () => {
    db = await initTestDatabase();
    const season = (
      await db.select().from(seasons).where(eq(seasons.status, 'regular')).limit(1)
    )[0]!;
    seasonId = season.id;
    teamId = (await db.select().from(games).where(eq(games.seasonId, seasonId)).limit(1))[0]!
      .homeTeamId;
    // A record no completed game explains: recalculating the season would change it.
    await db
      .insert(teamStats)
      .values({ teamId, seasonId, wins: 9 })
      .onConflictDoUpdate({ target: [teamStats.teamId, teamStats.seasonId], set: { wins: 9 } });
    vi.spyOn(DrizzleSeasonRepository.prototype, 'updateCurrentWeek').mockRejectedValue(
      new Error('connection lost')
    );
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('advancing the week saves none of it', async () => {
    const weekBefore = (await seasonRow()).currentWeek;

    await expect(call(advanceWeek, seasonId)).rejects.toThrow('connection lost');

    expect((await seasonRow()).currentWeek).toBe(weekBefore);
    expect(await winsOf()).toBe(9);
  });

  it('resetting the season saves none of it', async () => {
    const scheduleBefore = await gameIds();

    await expect(call(resetSeason, seasonId)).rejects.toThrow('connection lost');

    expect(await gameIds()).toEqual(scheduleBefore);
    expect(await winsOf()).toBe(9);
  });
});
