import { games, plays } from '@endzone/database/schema/games';
import { createTestDatabase } from '@endzone/database/testing/testDatabase';
import type { Database } from '@endzone/database/types';
import { and, eq, lte } from 'drizzle-orm';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { revealRoundTo } from './revealRoundTo';
import { careerSeasonForTest } from '../../testing/careerSeasonForTest';
import { weekPlayerForTest } from '../../testing/weekPlayerForTest';
import { advanceSeasonWeek } from '../season/advanceSeasonWeek';
import { decideRoundGames } from '../season/decideRoundGames/decideRoundGames';

const WILD_CARD = 18;

let db: Database;
let seasonId: string;
const week = () => ({ seasonId, week: WILD_CARD });

beforeEach(async () => {
  db = await createTestDatabase();
  vi.spyOn(console, 'log').mockImplementation(() => {});
  seasonId = (await careerSeasonForTest(db)).seasonId;
  await db
    .update(games)
    .set({ status: 'completed', homeScore: 24, awayScore: 17 })
    .where(and(eq(games.seasonId, seasonId), lte(games.week, 16)));
  await advanceSeasonWeek(db, { seasonId, week: 17 });
  await decideRoundGames(db, week(), weekPlayerForTest(db));
});

const playCount = async () => (await db.select({ id: plays.id }).from(plays)).length;

describe('revealing a round to a clock', () => {
  it('moves every game of the round together', async () => {
    const { round } = await revealRoundTo(db, week(), 900);

    expect(round.revealedUntil).toBeLessThanOrEqual(900);
    expect(round.revealedUntil).toBeGreaterThan(800);
    expect(round.games.every((line) => line.status === 'in_progress')).toBe(true);
    expect(round.games.every((line) => line.quarter <= 2)).toBe(true);
  }, 120_000);

  it('reveals nothing for a clock at or behind the round, and answers where it is', async () => {
    const { round: first } = await revealRoundTo(db, week(), 900);
    const copied = await playCount();

    const { round: again } = await revealRoundTo(db, week(), 600);

    expect(await playCount()).toBe(copied);
    expect(again.revealedUntil).toBe(first.revealedUntil);
    expect(again.scoring).toEqual([]);
  }, 120_000);

  it('answers only the scores this call revealed', async () => {
    const { round: first } = await revealRoundTo(db, week(), 1800);
    const { round: second } = await revealRoundTo(db, week(), 3600);

    const keys = (round: typeof first) =>
      round.scoring.map((score) => `${score.gameId}:${score.quarter}:${score.time}`);
    expect(keys(second).some((key) => keys(first).includes(key))).toBe(false);
  }, 120_000);

  it('ends every game once when revealed to its end', async () => {
    const { round, endedNow } = await revealRoundTo(db, week(), Infinity);
    const copied = await playCount();
    const again = await revealRoundTo(db, week(), Infinity);

    expect(endedNow).toBe(true);
    expect(again.endedNow).toBe(false);
    expect(round.complete).toBe(true);
    expect(round.revealedUntil).toBe(round.endsAt);
    expect(await playCount()).toBe(copied);
  }, 120_000);
});
