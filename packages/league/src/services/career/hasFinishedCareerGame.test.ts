import { careerSeasonGoals } from '@endzone/database/schema/careerJob';
import { careers } from '@endzone/database/schema/careers';
import { games } from '@endzone/database/schema/games';
import { createTestDatabase } from '@endzone/database/testing/testDatabase';
import type { Database } from '@endzone/database/types';
import { and, eq, ne, or } from 'drizzle-orm';
import { beforeEach, describe, expect, it } from 'vitest';

import { endCareer } from './endCareer';
import { hasFinishedCareerGame } from './hasFinishedCareerGame';
import { startCareer } from './startCareer';
import { accountForTest } from '../../testing/accountForTest';

const USER = '5c1a0000-0000-4000-8000-000000000140';
const OTHER = '5c1a0000-0000-4000-8000-000000000141';
const BASE_SEASON = 'season-2026';

let db: Database;

beforeEach(async () => {
  db = await createTestDatabase();
  await accountForTest(db, USER);
  await accountForTest(db, OTHER);
});

async function completeGame(seasonId: string, teamId: string, notTeamId?: string) {
  const involves = or(eq(games.homeTeamId, teamId), eq(games.awayTeamId, teamId));
  const avoids =
    notTeamId === undefined
      ? undefined
      : and(ne(games.homeTeamId, notTeamId), ne(games.awayTeamId, notTeamId));
  const [game] = await db
    .select({ id: games.id })
    .from(games)
    .where(and(eq(games.seasonId, seasonId), involves, avoids))
    .limit(1);
  await db.update(games).set({ status: 'completed' }).where(eq(games.id, game!.id));
}

describe('hasFinishedCareerGame', () => {
  it('is false for a new career', async () => {
    await startCareer(db, USER, 'team-cin');

    expect(await hasFinishedCareerGame(db, USER)).toBe(false);
  });

  it("is true once a game of the career's team is completed", async () => {
    const career = await startCareer(db, USER, 'team-cin');

    await completeGame(career.seasonId, 'team-cin');

    expect(await hasFinishedCareerGame(db, USER)).toBe(true);
  });

  it("is false when only another team's game of the season is completed", async () => {
    const career = await startCareer(db, USER, 'team-cin');

    await completeGame(career.seasonId, 'team-buf', 'team-cin');

    expect(await hasFinishedCareerGame(db, USER)).toBe(false);
  });

  it("is false for another account's game and for the league's base season", async () => {
    await startCareer(db, USER, 'team-cin');
    const other = await startCareer(db, OTHER, 'team-cin');

    await completeGame(other.seasonId, 'team-cin');
    await completeGame(BASE_SEASON, 'team-cin');

    expect(await hasFinishedCareerGame(db, USER)).toBe(false);
    expect(await hasFinishedCareerGame(db, OTHER)).toBe(true);
  });

  it('is true for a game completed in an ended career', async () => {
    const first = await startCareer(db, USER, 'team-cin');
    await completeGame(first.seasonId, 'team-cin');
    await endCareer(db, first.id);
    await startCareer(db, USER, 'team-buf');

    expect(await hasFinishedCareerGame(db, USER)).toBe(true);
  });

  it("is true for the old team's game after a move to another team", async () => {
    const career = await startCareer(db, USER, 'team-cin');
    await db.update(careers).set({ teamId: 'team-buf' }).where(eq(careers.id, career.id));
    await completeGame(career.seasonId, 'team-cin', 'team-buf');
    expect(await hasFinishedCareerGame(db, USER)).toBe(false);

    await db
      .insert(careerSeasonGoals)
      .values({
        careerId: career.id,
        seasonId: career.seasonId,
        teamId: 'team-cin',
        goal: 'playoffs',
        strengthRank: 10,
        expectedWinRate: '0.500',
      })
      .onConflictDoNothing();

    expect(await hasFinishedCareerGame(db, USER)).toBe(true);
  });
});
