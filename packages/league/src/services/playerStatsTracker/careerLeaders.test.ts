import { careerPlayers } from '@endzone/database/schema/careerPlayers';
import { players } from '@endzone/database/schema/players';
import { playerStats } from '@endzone/database/schema/playerStats';
import { createTestDatabase } from '@endzone/database/testing/testDatabase';
import type { Database } from '@endzone/database/types';
import { and, desc, eq } from 'drizzle-orm';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { findTeamPlayerLeaders } from './findTeamPlayerLeaders';
import { playerStatsTrackerService } from './playerStatsTracker';
import { accountForTest } from '../../testing/accountForTest';
import { startCareer } from '../career/startCareer';
import type { ActiveCareer } from '../career/types';

let db: Database;
let one: ActiveCareer;
let two: ActiveCareer;
let passerId: string;

beforeEach(async () => {
  db = await createTestDatabase();
  vi.spyOn(console, 'log').mockImplementation(() => {});
  one = await startCareer(
    db,
    await accountForTest(db, '5c1a0000-0000-4000-8000-0000000000f1'),
    'team-cin'
  );
  two = await startCareer(
    db,
    await accountForTest(db, '5c1a0000-0000-4000-8000-0000000000f2'),
    'team-cin'
  );
  const [passer] = await db
    .select({ id: players.id })
    .from(players)
    .where(and(eq(players.teamId, 'team-cin'), eq(players.position, 'QB')))
    .orderBy(desc(players.overallRating))
    .limit(1);
  passerId = passer!.id;
  await db.insert(playerStats).values([
    { playerId: passerId, seasonId: one.seasonId, gamesPlayed: 1, passingYards: 4100 },
    { playerId: passerId, seasonId: two.seasonId, gamesPlayed: 1, passingYards: 90 },
  ]);
});

describe("a career's leaders", () => {
  it("rank the career's own numbers, with the player's team in that career", async () => {
    await db
      .update(careerPlayers)
      .set({ teamId: 'team-buf' })
      .where(and(eq(careerPlayers.careerId, one.id), eq(careerPlayers.playerId, passerId)));

    const inOne = await playerStatsTrackerService.getTopStatLeaders(db, one.seasonId, 5);
    const inTwo = await playerStatsTrackerService.getTopStatLeaders(db, two.seasonId, 50);

    expect(inOne.passingYards[0]).toMatchObject({
      playerId: passerId,
      passingYards: 4100,
      teamId: 'team-buf',
    });
    expect(inTwo.passingYards.find((leader) => leader.playerId === passerId)).toMatchObject({
      passingYards: 90,
      teamId: 'team-cin',
    });
  });

  it("find the team's own player by the career's roster", async () => {
    await db
      .update(careerPlayers)
      .set({ teamId: 'team-buf' })
      .where(and(eq(careerPlayers.careerId, one.id), eq(careerPlayers.playerId, passerId)));

    const cincinnatiInOne = await findTeamPlayerLeaders(db, one.seasonId, 'team-cin', {});
    const buffaloInOne = await findTeamPlayerLeaders(db, one.seasonId, 'team-buf', {});
    const cincinnatiInTwo = await findTeamPlayerLeaders(db, two.seasonId, 'team-cin', {});

    expect(cincinnatiInOne.passingYards).toBeUndefined();
    expect(buffaloInOne.passingYards).toMatchObject({ playerId: passerId, passingYards: 4100 });
    expect(cincinnatiInTwo.passingYards).toMatchObject({ playerId: passerId, passingYards: 90 });
  });
});

describe('leaders level on a stat', () => {
  it('come in name order, the same on every read', async () => {
    const fresh = await startCareer(
      db,
      await accountForTest(db, '5c1a0000-0000-4000-8000-0000000000f3'),
      'team-cin'
    );
    const leaders = await playerStatsTrackerService.getTopStatLeaders(db, fresh.seasonId, 10);
    const tied = leaders.rushingYards.map((leader) => leader.playerName);

    expect(leaders.rushingYards.every((leader) => leader.rushingYards === 0)).toBe(true);
    const lastNames = await db
      .select({ firstName: players.firstName, lastName: players.lastName })
      .from(players)
      .orderBy(players.lastName, players.firstName, players.id)
      .limit(10);
    expect(tied).toEqual(lastNames.map((player) => `${player.firstName} ${player.lastName}`));
  });
});
