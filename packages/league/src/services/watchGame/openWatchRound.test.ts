import { games } from '@endzone/database/schema/games';
import { createTestDatabase } from '@endzone/database/testing/testDatabase';
import type { Database } from '@endzone/database/types';
import { and, eq, lte, or } from 'drizzle-orm';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { openWatchRound } from './openWatchRound';
import { careerSeasonForTest, missPlayoffsForTest } from '../../testing/careerSeasonForTest';
import { weekPlayerForTest } from '../../testing/weekPlayerForTest';
import { advanceSeasonWeek } from '../season/advanceSeasonWeek';

let db: Database;
let seasonId: string;
const TEAM = 'team-gb';

beforeEach(async () => {
  db = await createTestDatabase();
  vi.spyOn(console, 'log').mockImplementation(() => {});
  seasonId = (await careerSeasonForTest(db, TEAM)).seasonId;
  await db
    .update(games)
    .set({ status: 'completed', homeScore: 24, awayScore: 17 })
    .where(and(eq(games.seasonId, seasonId), lte(games.week, 16)));
  await missPlayoffsForTest(db, seasonId, TEAM);
  await advanceSeasonWeek(db, { seasonId, week: 17 });
});

const open = (week: number) =>
  openWatchRound(db, { seasonId, week, teamId: TEAM }, weekPlayerForTest(db));
const weekGames = (week: number) =>
  db
    .select()
    .from(games)
    .where(and(eq(games.seasonId, seasonId), eq(games.week, week)));

describe('opening a playoff round to watch', () => {
  it('decides a round still to be played and opens it at kickoff', async () => {
    const opened = await open(18);

    expect(opened).toMatchObject({ kind: 'round', advance: null });
    if (opened.kind !== 'round') return;
    expect(opened.round.revealedUntil).toBe(0);
    expect(opened.round.games.every((line) => line.status === 'in_progress')).toBe(true);
  }, 120_000);

  // Kansas City, the AFC's 2 seed in this season, hosts a Wild Card game and wins it.
  it("refuses when the player's team plays in the next round", async () => {
    await db
      .update(games)
      .set({ status: 'completed', homeScore: 30, awayScore: 3 })
      .where(and(eq(games.seasonId, seasonId), eq(games.week, 18)));

    const opened = await openWatchRound(
      db,
      { seasonId, week: 18, teamId: 'team-kc' },
      weekPlayerForTest(db)
    );

    expect(opened).toMatchObject({ kind: 'teamPlays', advance: { currentWeek: 19 } });
  }, 180_000);

  it('opens the next round when every game of this one is over', async () => {
    const own = or(eq(games.homeTeamId, TEAM), eq(games.awayTeamId, TEAM));
    await db
      .update(games)
      .set({ status: 'completed', homeScore: 30, awayScore: 3 })
      .where(and(eq(games.seasonId, seasonId), eq(games.week, 18)));
    await db
      .update(games)
      .set({ homeScore: 3, awayScore: 30 })
      .where(
        and(eq(games.seasonId, seasonId), eq(games.week, 18), own, eq(games.homeTeamId, TEAM))
      );
    await db
      .update(games)
      .set({ homeScore: 30, awayScore: 3 })
      .where(
        and(eq(games.seasonId, seasonId), eq(games.week, 18), own, eq(games.awayTeamId, TEAM))
      );

    const opened = await open(18);

    expect(opened).toMatchObject({
      kind: 'round',
      advance: { currentWeek: 19, transition: 'round_scheduled' },
      round: { week: 19 },
    });
    expect((await weekGames(19)).every((game) => game.status === 'in_progress')).toBe(true);
  }, 180_000);

  it('says the season is over after the Super Bowl', async () => {
    for (const week of [18, 19, 20]) {
      await advanceSeasonWeek(db, { seasonId, week, weekPlayer: weekPlayerForTest(db) });
    }
    await db
      .update(games)
      .set({ status: 'completed', homeScore: 31, awayScore: 28 })
      .where(and(eq(games.seasonId, seasonId), eq(games.week, 21)));

    expect(await open(21)).toEqual({
      kind: 'seasonComplete',
      advance: { currentWeek: 22, transition: 'season_completed' },
    });
  }, 240_000);
});
