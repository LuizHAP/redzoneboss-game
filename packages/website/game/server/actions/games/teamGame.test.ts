import { games } from '@endzone/database/schema/games';
import type { Database } from '@endzone/database/types';
import { startedLeagueForTest } from '@endzone/league/testing/leagueForTest';
import { and, eq, sql } from 'drizzle-orm';
import { beforeEach, describe, expect, it } from 'vitest';

import { teamGame } from './teamGame';

import { playerForTest } from '@game/server/testing/playerForTest';
import { openServerTestDatabase } from '@game/server/testing/serverTestDatabase';
import { signUpForTest } from '@game/server/testing/signUpForTest';

import { leagueRefusalMessage } from '@/lib/leagues/leagueMessages';

const A = '7a1c2b3a-0000-4000-8000-0000000000d1';
const B = '7a1c2b3a-0000-4000-8000-0000000000d2';

describe('the live game of a league member', () => {
  let db: Database;
  let seasonId: string;
  let weekOne: (typeof games.$inferSelect)[];

  beforeEach(async () => {
    db = await openServerTestDatabase();
    await signUpForTest(db, A);
    await signUpForTest(db, B);
    const world = await startedLeagueForTest(db, {
      ownerId: A,
      seats: [
        { userId: A, teamId: 'team-gb' },
        { userId: B, teamId: 'team-kc' },
      ],
    });
    seasonId = world.seasonId;
    weekOne = await db
      .select()
      .from(games)
      .where(and(eq(games.seasonId, seasonId), eq(games.week, 1)));
  });

  const seat = (user: string, teamId: string) =>
    db.execute(sql`update league_seats set team_id = ${teamId} where user_id = ${user}`);

  it('refuses a game whose two clubs both have a seat', async () => {
    const game = weekOne[0]!;
    await db.execute(
      sql`update league_seats set team_id = ${game.awayTeamId} where user_id = ${B}`
    );
    await seat(A, game.homeTeamId);

    await expect(teamGame(await playerForTest(A), game.id)).rejects.toMatchObject({
      reason: leagueRefusalMessage('human_game_live'),
      code: 'human_game_live',
    });
  });

  it('plays a game with one human club as before', async () => {
    const game = weekOne[0]!;
    const free = weekOne.find(
      (other) => other.homeTeamId !== game.homeTeamId && other.homeTeamId !== game.awayTeamId
    )!;
    await db.execute(
      sql`update league_seats set team_id = ${free.homeTeamId} where user_id = ${B}`
    );
    await seat(A, game.homeTeamId);

    expect((await teamGame(await playerForTest(A), game.id)).id).toBe(game.id);
  });
});
