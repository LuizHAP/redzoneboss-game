import { games } from '@endzone/database/schema/games';
import { teamStats } from '@endzone/database/schema/seasons';
import { createTestDatabase } from '@endzone/database/testing/testDatabase';
import type { Database } from '@endzone/database/types';
import type { PlayoffRound } from '@endzone/shared/types/season';
import { and, eq } from 'drizzle-orm';
import { beforeEach, describe, expect, it } from 'vitest';

import { closePlayoffRound } from './closePlayoffRound';
import { startPlayoffs } from './startPlayoffs';
import {
  careerSeasonForTest,
  recordsForTest,
  seasonRow,
} from '../../../testing/careerSeasonForTest';

let db: Database;
let seasonId: string;

beforeEach(async () => {
  db = await createTestDatabase();
  seasonId = (await careerSeasonForTest(db)).seasonId;
  await recordsForTest(db, seasonId);
  await startPlayoffs(db, seasonId);
});

const roundGames = (round: PlayoffRound) =>
  db
    .select()
    .from(games)
    .where(and(eq(games.seasonId, seasonId), eq(games.playoffRound, round)));

// The home team wins every game, as chalk as a bracket gets.
async function play(round: PlayoffRound): Promise<void> {
  await db
    .update(games)
    .set({ status: 'completed', homeScore: 27, awayScore: 20 })
    .where(and(eq(games.seasonId, seasonId), eq(games.playoffRound, round)));
}

async function finishes() {
  return db
    .select({ teamId: teamStats.teamId, finish: teamStats.playoffFinish })
    .from(teamStats)
    .where(eq(teamStats.seasonId, seasonId));
}

describe('closing a playoff round', () => {
  it('records the Wild Card losers and pairs the Divisional round, seed 1 at home', async () => {
    await play('wild_card');

    expect(await closePlayoffRound(db, await seasonRow(db, seasonId), 'wild_card')).toBe(
      'round_scheduled'
    );

    expect((await finishes()).filter((row) => row.finish === 'wild_card')).toHaveLength(6);
    const divisional = await roundGames('divisional');
    expect(divisional).toHaveLength(4);
    expect(divisional.every((game) => game.week === 19 && game.status === 'scheduled')).toBe(true);
    const ones = (await db.select().from(teamStats).where(eq(teamStats.seasonId, seasonId)))
      .filter((row) => row.playoffSeed === 1)
      .map((row) => row.teamId);
    expect(ones).toHaveLength(2);
    expect(ones.every((id) => divisional.some((game) => game.homeTeamId === id))).toBe(true);
    expect(await seasonRow(db, seasonId)).toMatchObject({ status: 'playoffs', currentWeek: 19 });
  });

  it('schedules the next round once when asked twice', async () => {
    await play('wild_card');
    await closePlayoffRound(db, await seasonRow(db, seasonId), 'wild_card');

    expect(await closePlayoffRound(db, await seasonRow(db, seasonId), 'wild_card')).toBeNull();
    expect(await roundGames('divisional')).toHaveLength(4);
  });

  it('crowns one champion and completes the season after the Super Bowl', async () => {
    for (const round of ['wild_card', 'divisional', 'conference'] as const) {
      await play(round);
      await closePlayoffRound(db, await seasonRow(db, seasonId), round);
    }
    const [superBowl] = await roundGames('super_bowl');
    expect(superBowl).toBeDefined();
    await play('super_bowl');

    expect(await closePlayoffRound(db, await seasonRow(db, seasonId), 'super_bowl')).toBe(
      'season_completed'
    );

    const rows = await finishes();
    expect(rows.filter((row) => row.finish === 'champion').map((row) => row.teamId)).toEqual([
      superBowl!.homeTeamId,
    ]);
    expect(rows.filter((row) => row.finish === 'super_bowl')).toHaveLength(1);
    expect(rows.filter((row) => row.finish === 'conference')).toHaveLength(2);
    expect(rows.filter((row) => row.finish === 'divisional')).toHaveLength(4);
    expect(await seasonRow(db, seasonId)).toMatchObject({
      status: 'completed',
      endDate: superBowl!.scheduledDate,
    });
  });

  // A stale week from the client closed an unplayed Super Bowl: a season with no champion.
  it('refuses to close a round with no games, leaving the season as it was', async () => {
    await expect(
      closePlayoffRound(db, await seasonRow(db, seasonId), 'super_bowl')
    ).rejects.toThrow('no games');

    expect(await seasonRow(db, seasonId)).toMatchObject({ status: 'playoffs' });
    expect((await finishes()).filter((row) => row.finish === 'champion')).toEqual([]);
  });
});
