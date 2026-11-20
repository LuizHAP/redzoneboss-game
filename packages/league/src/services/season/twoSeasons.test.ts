import { games } from '@endzone/database/schema/games';
import { seasons, teamStats } from '@endzone/database/schema/seasons';
import { createTestDatabase } from '@endzone/database/testing/testDatabase';
import type { Database } from '@endzone/database/types';
import { and, eq, isNull, ne, sql } from 'drizzle-orm';
import { beforeEach, describe, expect, it } from 'vitest';

import { advanceSeasonWeek } from './advanceSeasonWeek';
import { careerSeasonForTest, seasonRow } from '../../testing/careerSeasonForTest';
import { autoCompleteDraft } from '../draft/autoCompleteDraft';
import { runOffseason } from '../offseason/runOffseason';

let db: Database;

beforeEach(async () => {
  db = await createTestDatabase();
});

// Every unfinished game of the week ends with a winner, as the week's simulation would leave it.
async function playWeek(seasonId: string, week: number): Promise<void> {
  await db
    .update(games)
    .set({
      status: 'completed',
      homeScore: sql`10 + abs(hashtext(${games.id})) % 25`,
      awayScore: sql`11 + abs(hashtext(${games.id} || 'away')) % 25`,
    })
    .where(and(eq(games.seasonId, seasonId), eq(games.week, week), ne(games.status, 'completed')));
  await db.execute(sql`update games set away_score = away_score + 1
    where season_id = ${seasonId} and week = ${week} and home_score = away_score`);
}

async function playSeason(seasonId: string): Promise<void> {
  for (let guard = 0; guard < 30; guard++) {
    const season = await seasonRow(db, seasonId);
    if (season.status === 'completed') return;
    const week = season.currentWeek ?? 1;
    await playWeek(seasonId, week);
    await advanceSeasonWeek(db, { seasonId, week });
  }
  throw new Error('The season never ended');
}

const champion = (seasonId: string) =>
  db
    .select({ teamId: teamStats.teamId })
    .from(teamStats)
    .where(and(eq(teamStats.seasonId, seasonId), eq(teamStats.playoffFinish, 'champion')));

describe('a career over two seasons', () => {
  it('plays 2026 to a champion, opens 2027 with its own schedule and plays it to a champion', async () => {
    const career = await careerSeasonForTest(db);

    await playSeason(career.seasonId);
    const [first] = await champion(career.seasonId);
    expect(first).toBeDefined();

    const next = await runOffseason(db, career.id, career.seasonId, { coachRenewals: 'automatic' });
    const scheduled = await db.select().from(games).where(eq(games.seasonId, next.seasonId));
    expect(scheduled).toHaveLength(272);
    expect(new Set(scheduled.map((g) => g.week)).size).toBe(18);
    const records = await db.select().from(teamStats).where(eq(teamStats.seasonId, next.seasonId));
    expect(records.every((r) => r.wins + r.losses + r.ties === 0)).toBe(true);

    await expect(advanceSeasonWeek(db, { seasonId: next.seasonId })).rejects.toMatchObject({
      statusCode: 409,
    });
    await autoCompleteDraft(db, career.id, next.seasonId);

    await playSeason(next.seasonId);
    expect(await champion(next.seasonId)).toHaveLength(1);
    expect(await seasonRow(db, next.seasonId)).toMatchObject({ year: 2027, status: 'completed' });

    expect(await champion(career.seasonId)).toEqual([first]);
    const history = await db.select().from(seasons).where(eq(seasons.careerId, career.id));
    expect(history.map((s) => s.year).sort()).toEqual([2026, 2027]);
    const regularGames2027 = await db
      .select()
      .from(games)
      .where(and(eq(games.seasonId, next.seasonId), isNull(games.playoffRound)));
    expect(regularGames2027).toHaveLength(272);
  }, 180_000);
});
