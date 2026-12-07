import { careerPlayers } from '@endzone/database/schema/careerPlayers';
import { createTestDatabase } from '@endzone/database/testing/testDatabase';
import type { Database } from '@endzone/database/types';
import { LEADER_CATEGORIES } from '@endzone/shared/types/playerPage';
import { and, eq, inArray } from 'drizzle-orm';
import { beforeEach, describe, expect, it } from 'vitest';

import { getStatLeaders } from './getStatLeaders';
import { giveStat, playersOf, statKeyOf } from './statLeadersTestHelpers';
import {
  leaderColumnOf,
  positionsOfLeaderCategory,
} from '../../domains/playerPage/leaderCategories';
import { rosterScopeOfSeason } from '../../repositories/roster/rosterScopeOfSeason';
import { leaderRankOf } from '../../repositories/stats/leaderRankOf';
import { accountForTest } from '../../testing/accountForTest';
import { startCareer } from '../career/startCareer';
import type { ActiveCareer } from '../career/types';

let db: Database;
let one: ActiveCareer;
let two: ActiveCareer;

beforeEach(async () => {
  db = await createTestDatabase();
  one = await startCareer(
    db,
    await accountForTest(db, '5c1a0000-0000-4000-8000-0000000000b1'),
    'team-cin'
  );
  two = await startCareer(
    db,
    await accountForTest(db, '5c1a0000-0000-4000-8000-0000000000b2'),
    'team-cin'
  );
});

const read = (
  career: ActiveCareer,
  category: (typeof LEADER_CATEGORIES)[number],
  teamId = 'team-cin'
) => getStatLeaders(db, { seasonId: career.seasonId, teamId, category });

describe("the coach's player", () => {
  it('is the starter whichever order the database holds the starter and the backup', async () => {
    const [starter, backup] = await playersOf(db, 'team-cin', 'QB');
    await giveStat(db, one.seasonId, backup!.id, { passingYards: 100 });
    await giveStat(db, one.seasonId, starter!.id, { passingYards: 3000 });
    await giveStat(db, two.seasonId, starter!.id, { passingYards: 3000 });
    await giveStat(db, two.seasonId, backup!.id, { passingYards: 100 });

    expect((await read(one, 'passingYards')).ownPlayerId).toBe(starter!.id);
    expect((await read(two, 'passingYards')).ownPlayerId).toBe(starter!.id);
  });

  it('is the best of his team in a touchdown category, ranked there', async () => {
    const [own] = await playersOf(db, 'team-cin', 'QB');
    const [buf] = await playersOf(db, 'team-buf', 'QB');
    const [kc] = await playersOf(db, 'team-kc', 'QB');
    await giveStat(db, one.seasonId, own!.id, { passingYards: 1000, passingTouchdowns: 50 });
    await giveStat(db, one.seasonId, buf!.id, { passingYards: 3000, passingTouchdowns: 1 });
    await giveStat(db, one.seasonId, kc!.id, { passingYards: 2000, passingTouchdowns: 2 });

    const yards = await read(one, 'passingYards');
    const touchdowns = await read(one, 'passingTouchdowns');

    expect(yards.rows.find((row) => row.playerId === own!.id)?.rank).toBe(3);
    expect(touchdowns.ownPlayerId).toBe(own!.id);
    expect(touchdowns.rows.find((row) => row.playerId === own!.id)?.rank).toBe(1);
  });

  it("gives the coach's kicker a real rank in Field Goals", async () => {
    const [own] = await playersOf(db, 'team-cin', 'K');
    const [other] = await playersOf(db, 'team-buf', 'K');
    await giveStat(db, one.seasonId, other!.id, { fieldGoalsMade: 9, fieldGoalsAttempted: 10 });
    await giveStat(db, one.seasonId, own!.id, { fieldGoalsMade: 5, fieldGoalsAttempted: 6 });

    const leaders = await read(one, 'fieldGoalsMade');

    expect(leaders.ownPlayerId).toBe(own!.id);
    expect(leaders.rows.find((row) => row.playerId === own!.id)?.rank).toBe(2);
  });

  it.each(LEADER_CATEGORIES)(
    'exists in %s for a team with a player of the category',
    async (category) => {
      const [position] = positionsOfLeaderCategory(category);
      const [rival] = await playersOf(db, 'team-buf', position!);
      await giveStat(db, one.seasonId, rival!.id, { [statKeyOf(category)]: 10 });

      const leaders = await read(one, category);

      expect(leaders.ownPlayerId).not.toBeNull();
      expect(leaders.rows.some((row) => row.playerId === leaders.ownPlayerId)).toBe(true);
    }
  );

  it('ranks level players in the list order, the own row at its index plus one', async () => {
    const [own] = await playersOf(db, 'team-cin', 'QB');
    const [rival] = await playersOf(db, 'team-buf', 'QB');
    await giveStat(db, one.seasonId, own!.id, { passingYards: 2500 });
    await giveStat(db, one.seasonId, rival!.id, { passingYards: 2500 });

    const leaders = await read(one, 'passingYards');

    const index = leaders.rows.findIndex((row) => row.playerId === own!.id);
    expect(leaders.rows[index]!.rank).toBe(index + 1);
    expect(leaders.rows.map((row) => row.rank)).toEqual([1, 2]);
  });

  it('is added last with no rank when his team has no row but the list has others', async () => {
    const [rival] = await playersOf(db, 'team-buf', 'QB');
    const [best] = await playersOf(db, 'team-cin', 'QB');
    await giveStat(db, one.seasonId, rival!.id, { passingYards: 2500 });

    const leaders = await read(one, 'passingYards');

    expect(leaders.rows).toHaveLength(2);
    expect(leaders.ownPlayerId).toBe(best!.id);
    expect(leaders.rows[1]).toMatchObject({
      playerId: best!.id,
      rank: null,
      value: 0,
      gamesPlayed: 0,
    });
  });

  it('keeps a coach player with a stat row and no game in the list, at his rank with value 0', async () => {
    const [own] = await playersOf(db, 'team-cin', 'QB');
    const [rival] = await playersOf(db, 'team-buf', 'QB');
    await giveStat(db, one.seasonId, rival!.id, { passingYards: 2500 });
    await giveStat(db, one.seasonId, own!.id, { passingYards: 0, gamesPlayed: 0 });

    const leaders = await read(one, 'passingYards');

    expect(leaders.ownPlayerId).toBe(own!.id);
    expect(leaders.rows.find((row) => row.playerId === own!.id)).toMatchObject({
      value: 0,
      gamesPlayed: 0,
      rank: 2,
    });
  });

  it('is null, with no rows and no teams, when nobody has the stat yet', async () => {
    expect(await read(one, 'sacks')).toEqual({
      category: 'sacks',
      rows: [],
      teams: {},
      ownPlayerId: null,
    });
  });

  it('is null when his team has nobody at the category positions', async () => {
    const own = await playersOf(db, 'team-cin', 'K');
    const [rival] = await playersOf(db, 'team-buf', 'K');
    await giveStat(db, one.seasonId, rival!.id, { fieldGoalsMade: 4 });
    await db
      .update(careerPlayers)
      .set({ teamId: 'team-buf' })
      .where(
        and(
          eq(careerPlayers.careerId, one.id),
          inArray(
            careerPlayers.playerId,
            own.map((player) => player.id)
          )
        )
      );

    expect((await read(one, 'fieldGoalsMade')).ownPlayerId).toBeNull();
  });

  it("finds the team's own player by the career's roster", async () => {
    const [passer] = await playersOf(db, 'team-cin', 'QB');
    await giveStat(db, one.seasonId, passer!.id, { passingYards: 4100 });
    await giveStat(db, two.seasonId, passer!.id, { passingYards: 90 });
    await db
      .update(careerPlayers)
      .set({ teamId: 'team-buf' })
      .where(and(eq(careerPlayers.careerId, one.id), eq(careerPlayers.playerId, passer!.id)));

    const cincinnatiInOne = await read(one, 'passingYards', 'team-cin');
    const buffaloInOne = await read(one, 'passingYards', 'team-buf');
    const cincinnatiInTwo = await read(two, 'passingYards', 'team-cin');

    expect(cincinnatiInOne.ownPlayerId).not.toBe(passer!.id);
    expect(buffaloInOne.ownPlayerId).toBe(passer!.id);
    expect(buffaloInOne.rows[0]).toMatchObject({ value: 4100 });
    expect(cincinnatiInTwo.ownPlayerId).toBe(passer!.id);
    expect(cincinnatiInTwo.rows[0]).toMatchObject({ value: 90 });
  });
});

describe('the teams of the list', () => {
  it('hold each row team once, with its logo', async () => {
    const [cin] = await playersOf(db, 'team-cin', 'QB');
    const [buf] = await playersOf(db, 'team-buf', 'QB');
    const [buf2] = (await playersOf(db, 'team-buf', 'QB')).slice(1);
    for (const player of [cin, buf, buf2]) {
      await giveStat(db, one.seasonId, player!.id, { passingYards: 10 });
    }

    const leaders = await read(one, 'passingYards');

    expect(Object.keys(leaders.teams).sort()).toEqual(['team-buf', 'team-cin']);
    expect(leaders.teams['team-buf']).toMatchObject({
      abbreviation: 'BUF',
      logoUrl: expect.stringContaining('buf'),
    });
  });
});

describe('the ranks of the list', () => {
  it.each(LEADER_CATEGORIES)('equal the ranks of the player page in %s', async (category) => {
    const [position] = positionsOfLeaderCategory(category);
    const team = (await playersOf(db, 'team-buf', position!)).slice(0, 3);
    for (const [index, player] of team.entries()) {
      await giveStat(db, one.seasonId, player.id, {
        [statKeyOf(category)]: 100 - index * 10,
        ...(category === 'fieldGoalsMade' ? { fieldGoalsAttempted: 12 } : {}),
      });
    }
    const scope = await rosterScopeOfSeason(db, one.seasonId);

    const { rows } = await read(one, category);

    expect(rows.length).toBeGreaterThan(0);
    for (const row of rows.filter((entry) => entry.value > 0)) {
      const page = await leaderRankOf(
        db,
        scope,
        one.seasonId,
        row.playerId,
        leaderColumnOf(category)
      );
      expect(page?.rank).toBe(row.rank);
    }
  });
});
