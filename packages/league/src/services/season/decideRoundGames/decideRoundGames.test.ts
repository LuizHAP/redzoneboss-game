import { games } from '@endzone/database/schema/games';
import { decidedPlays } from '@endzone/database/schema/liveGames';
import type { NewDecidedPlay } from '@endzone/database/schema/schema';
import { createTestDatabase } from '@endzone/database/testing/testDatabase';
import type { Database } from '@endzone/database/types';
import { and, eq, inArray, lte } from 'drizzle-orm';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { decideRoundGames } from './decideRoundGames';
import { careerSeasonForTest } from '../../../testing/careerSeasonForTest';
import { weekPlayerForTest } from '../../../testing/weekPlayerForTest';
import { decideWeekGames } from '../../backgroundGameSimulation/decideWeekGames/decideWeekGames';
import { advanceSeasonWeek } from '../advanceSeasonWeek';

const LONG = 180_000;
const WILD_CARD = 18;

let db: Database;
let seasonId: string;

beforeEach(async () => {
  db = await createTestDatabase();
  vi.spyOn(console, 'log').mockImplementation(() => {});
  seasonId = (await careerSeasonForTest(db)).seasonId;
  await db
    .update(games)
    .set({ status: 'completed', homeScore: 24, awayScore: 17 })
    .where(and(eq(games.seasonId, seasonId), lte(games.week, 16)));
  await advanceSeasonWeek(db, { seasonId, week: 17 });
});

const roundGames = () =>
  db
    .select()
    .from(games)
    .where(and(eq(games.seasonId, seasonId), eq(games.week, WILD_CARD)));

const comparable = (plays: NewDecidedPlay[]) =>
  plays.map(({ gameId, ordinal, elapsedStart, homeScore, awayScore, isFinal, row }) => ({
    gameId,
    ordinal,
    elapsedStart,
    homeScore,
    awayScore,
    isFinal,
    description: (row as { description: string }).description,
  }));

describe('deciding a playoff round', () => {
  it(
    'plays every scheduled game of the week to its end and saves it in progress',
    async () => {
      const decided = await decideRoundGames(
        db,
        { seasonId, week: WILD_CARD },
        weekPlayerForTest(db)
      );

      const round = await roundGames();
      expect(decided).toBe(6);
      expect(round.map((game) => game.status)).toEqual(Array(6).fill('in_progress'));
      const finals = await db
        .select()
        .from(decidedPlays)
        .where(
          and(
            inArray(
              decidedPlays.gameId,
              round.map((game) => game.id)
            ),
            eq(decidedPlays.isFinal, true)
          )
        );
      expect(finals).toHaveLength(6);
      expect(finals.every((final) => final.homeScore !== final.awayScore)).toBe(true);
    },
    LONG
  );

  it(
    'gives the same plays every time the same games are decided',
    async () => {
      const week = { seasonId, week: WILD_CARD };
      const first = await decideWeekGames(db, week, weekPlayerForTest(db));
      const second = await decideWeekGames(db, week, weekPlayerForTest(db));

      expect(first.length).toBeGreaterThan(600);
      expect(comparable(second)).toEqual(comparable(first));
    },
    LONG
  );

  it(
    'keeps the first decision when the week is decided again',
    async () => {
      const week = { seasonId, week: WILD_CARD };
      await decideRoundGames(db, week, weekPlayerForTest(db));
      const before = await db.select().from(decidedPlays);

      expect(await decideRoundGames(db, week, weekPlayerForTest(db))).toBe(0);
      expect(await db.select().from(decidedPlays)).toEqual(before);
    },
    LONG
  );

  it('leaves the other weeks alone', async () => {
    await decideRoundGames(db, { seasonId, week: 19 }, weekPlayerForTest(db));

    expect((await roundGames()).every((game) => game.status === 'scheduled')).toBe(true);
    expect(await db.select().from(decidedPlays)).toHaveLength(0);
  });
});
