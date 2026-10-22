import { careerPlayers } from '@endzone/database/schema/careerPlayers';
import { games } from '@endzone/database/schema/games';
import { players } from '@endzone/database/schema/players';
import { playerStats } from '@endzone/database/schema/playerStats';
import { createTestDatabase } from '@endzone/database/testing/testDatabase';
import type { Database } from '@endzone/database/types';
import { and, desc, eq, or } from 'drizzle-orm';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { prepareTeamRoster } from './prepareTeamRoster';
import { simulateGameQuick } from './simulateInstantGame';
import { accountForTest } from '../../testing/accountForTest';
import { startCareer } from '../career/startCareer';
import type { ActiveCareer } from '../career/types';

const LONG = 60_000;

let db: Database;
let one: ActiveCareer;
let two: ActiveCareer;
let quarterbackId: string;

beforeEach(async () => {
  db = await createTestDatabase();
  vi.spyOn(console, 'log').mockImplementation(() => {});
  one = await startCareer(
    db,
    await accountForTest(db, '5c1a0000-0000-4000-8000-0000000000e1'),
    'team-cin'
  );
  two = await startCareer(
    db,
    await accountForTest(db, '5c1a0000-0000-4000-8000-0000000000e2'),
    'team-cin'
  );
  const [quarterback] = await db
    .select({ id: players.id })
    .from(players)
    .where(
      and(eq(players.teamId, 'team-cin'), eq(players.position, 'QB'), eq(players.status, 'active'))
    )
    .orderBy(desc(players.overallRating))
    .limit(1);
  quarterbackId = quarterback!.id;
  await db
    .update(careerPlayers)
    .set({ status: 'inactive' })
    .where(and(eq(careerPlayers.careerId, one.id), eq(careerPlayers.playerId, quarterbackId)));
});

async function weekOneGame(career: ActiveCareer): Promise<string> {
  const [game] = await db
    .select({ id: games.id })
    .from(games)
    .where(
      and(
        eq(games.seasonId, career.seasonId),
        eq(games.week, 1),
        or(eq(games.homeTeamId, 'team-cin'), eq(games.awayTeamId, 'team-cin'))
      )
    );
  return game!.id;
}

describe("a game plays with its career's roster", () => {
  it("leaves out a player the career benched, and keeps him in another career's", async () => {
    const inOne = await prepareTeamRoster(db, 'team-cin', { careerId: one.id });
    const inTwo = await prepareTeamRoster(db, 'team-cin', { careerId: two.id });

    expect(inOne.players.map((player) => player.id)).not.toContain(quarterbackId);
    expect(inTwo.players.map((player) => player.id)).toContain(quarterbackId);
  });

  it(
    'simulates without him in that career only',
    async () => {
      await simulateGameQuick(db, await weekOneGame(one));
      await simulateGameQuick(db, await weekOneGame(two));

      const statsOf = (seasonId: string) =>
        db
          .select()
          .from(playerStats)
          .where(and(eq(playerStats.seasonId, seasonId), eq(playerStats.playerId, quarterbackId)));
      expect(await statsOf(one.seasonId)).toEqual([]);
      expect((await statsOf(two.seasonId))[0]?.gamesPlayed).toBe(1);
    },
    LONG
  );
});
