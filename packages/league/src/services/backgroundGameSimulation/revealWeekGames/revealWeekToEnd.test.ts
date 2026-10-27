import { games, plays } from '@endzone/database/schema/games';
import { decidedPlays } from '@endzone/database/schema/liveGames';
import { createTestDatabase } from '@endzone/database/testing/testDatabase';
import type { Database } from '@endzone/database/types';
import { and, eq, inArray, lte } from 'drizzle-orm';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { revealWeekGames } from './revealWeekGames';
import { revealWeekToEnd } from './revealWeekToEnd';
import { careerSeasonForTest } from '../../../testing/careerSeasonForTest';
import { weekPlayerForTest } from '../../../testing/weekPlayerForTest';
import { advanceSeasonWeek } from '../../season/advanceSeasonWeek';
import { decideRoundGames } from '../../season/decideRoundGames/decideRoundGames';

const WILD_CARD = 18;
const statements: string[] = [];

let db: Database;
let seasonId: string;

beforeEach(async () => {
  statements.length = 0;
  db = await createTestDatabase({ logger: { logQuery: (query) => statements.push(query) } });
  vi.spyOn(console, 'log').mockImplementation(() => {});
  seasonId = (await careerSeasonForTest(db)).seasonId;
  await db
    .update(games)
    .set({ status: 'completed', homeScore: 24, awayScore: 17 })
    .where(and(eq(games.seasonId, seasonId), lte(games.week, 16)));
  await advanceSeasonWeek(db, { seasonId, week: 17 });
  await decideRoundGames(db, { seasonId, week: WILD_CARD }, weekPlayerForTest(db));
});

const week = () => ({ seasonId, week: WILD_CARD });

describe('revealing a decided week to its end', () => {
  it('locks the season before copying a play, so a watch in flight cannot copy it too', async () => {
    statements.length = 0;
    await db.transaction((tx) => revealWeekToEnd(tx, week()));

    const lock = statements.findIndex((sql) => /from "seasons".* for update/i.test(sql));
    const firstCopy = statements.findIndex((sql) => /insert into "plays"/i.test(sql));
    expect(lock).toBeGreaterThanOrEqual(0);
    expect(lock).toBeLessThan(firstCopy);
  });

  it('copies the rest of a half-revealed week once, every decided play exactly once', async () => {
    await db.transaction((tx) => revealWeekGames(tx, week(), 1800));
    await db.transaction((tx) => revealWeekToEnd(tx, week()));
    await db.transaction((tx) => revealWeekToEnd(tx, week()));

    const round = await db
      .select()
      .from(games)
      .where(and(eq(games.seasonId, seasonId), eq(games.week, WILD_CARD)));
    expect(round.every((game) => game.status === 'completed')).toBe(true);
    const ids = round.map((game) => game.id);
    const copied = await db
      .select({ gameId: plays.gameId })
      .from(plays)
      .where(inArray(plays.gameId, ids));
    const decided = await db
      .select({ gameId: decidedPlays.gameId })
      .from(decidedPlays)
      .where(inArray(decidedPlays.gameId, ids));
    expect(copied.length).toBe(decided.length);
  });
});
