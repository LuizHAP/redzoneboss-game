import { games } from '@endzone/database/schema/games';
import { decidedPlays } from '@endzone/database/schema/liveGames';
import { createTestDatabase } from '@endzone/database/testing/testDatabase';
import type { Database } from '@endzone/database/types';
import { and, eq, lte } from 'drizzle-orm';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { openWatchRound } from './openWatchRound';
import { revealRoundTo } from './revealRoundTo';
import { careerSeasonForTest } from '../../testing/careerSeasonForTest';
import { weekPlayerForTest } from '../../testing/weekPlayerForTest';
import { advanceSeasonWeek } from '../season/advanceSeasonWeek';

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

describe('leaving a watched round half-way', () => {
  it('ends every game of it at the result it was heading to when the season advances', async () => {
    await openWatchRound(db, { seasonId, week: WILD_CARD, teamId: 'none' }, weekPlayerForTest(db));
    await revealRoundTo(db, { seasonId, week: WILD_CARD }, 1800);
    const finals = await db.select().from(decidedPlays).where(eq(decidedPlays.isFinal, true));

    await advanceSeasonWeek(db, { seasonId, week: WILD_CARD, weekPlayer: weekPlayerForTest(db) });

    const round = await db
      .select()
      .from(games)
      .where(and(eq(games.seasonId, seasonId), eq(games.week, WILD_CARD)));
    expect(round).toHaveLength(6);
    for (const game of round) {
      const final = finals.find((row) => row.gameId === game.id);
      expect(game).toMatchObject({
        status: 'completed',
        homeScore: final?.homeScore,
        awayScore: final?.awayScore,
      });
    }
  }, 120_000);

  it('opens a half-watched round where it was, with the scores so far', async () => {
    await openWatchRound(db, { seasonId, week: WILD_CARD, teamId: 'none' }, weekPlayerForTest(db));
    const { round: half } = await revealRoundTo(db, { seasonId, week: WILD_CARD }, 1800);

    const reopened = await openWatchRound(
      db,
      { seasonId, week: WILD_CARD, teamId: 'none' },
      weekPlayerForTest(db)
    );

    expect(reopened).toMatchObject({ kind: 'round', advance: null });
    if (reopened.kind !== 'round') return;
    expect(reopened.round.revealedUntil).toBe(half.revealedUntil);
    expect(reopened.round.scoring.length).toBeGreaterThan(0);
  }, 120_000);
});
