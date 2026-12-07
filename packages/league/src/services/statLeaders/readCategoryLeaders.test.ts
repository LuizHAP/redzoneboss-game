import { careerPlayers } from '@endzone/database/schema/careerPlayers';
import { players } from '@endzone/database/schema/players';
import { createTestDatabase } from '@endzone/database/testing/testDatabase';
import type { Database } from '@endzone/database/types';
import { and, eq } from 'drizzle-orm';
import { beforeEach, describe, expect, it } from 'vitest';

import { readCategoryLeaders } from './readCategoryLeaders';
import { giveStat, playersOf } from './statLeadersTestHelpers';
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
    await accountForTest(db, '5c1a0000-0000-4000-8000-0000000000a1'),
    'team-cin'
  );
  two = await startCareer(
    db,
    await accountForTest(db, '5c1a0000-0000-4000-8000-0000000000a2'),
    'team-cin'
  );
});

const ids = (rows: { playerId: string }[]) => rows.map((row) => row.playerId);

describe('the rows of a category', () => {
  it('hold a player of any position with more than 0 of the stat', async () => {
    const [qb] = await playersOf(db, 'team-cin', 'QB');
    await giveStat(db, one.seasonId, qb!.id, { rushingYards: 300 });

    const rows = await readCategoryLeaders(db, one.seasonId, 'rushingYards');

    expect(rows).toEqual([expect.objectContaining({ playerId: qb!.id, value: 300, rank: 1 })]);
  });

  it('hold an own-position player with 0 and one game, not one with no game or no stat row', async () => {
    const [played, noGame, noRow] = await playersOf(db, 'team-cin', 'RB');
    await giveStat(db, one.seasonId, played!.id, { rushingYards: 0, gamesPlayed: 1 });
    await giveStat(db, one.seasonId, noGame!.id, { rushingYards: 0, gamesPlayed: 0 });

    const rows = await readCategoryLeaders(db, one.seasonId, 'rushingYards');

    expect(ids(rows)).toContain(played!.id);
    expect(ids(rows)).not.toContain(noGame!.id);
    expect(ids(rows)).not.toContain(noRow!.id);
  });

  it('carry no team for a free agent', async () => {
    const [qb] = await playersOf(db, 'team-cin', 'QB');
    await giveStat(db, one.seasonId, qb!.id, { passingYards: 10 });
    await db
      .update(careerPlayers)
      .set({ teamId: null })
      .where(and(eq(careerPlayers.careerId, one.id), eq(careerPlayers.playerId, qb!.id)));

    const rows = await readCategoryLeaders(db, one.seasonId, 'passingYards');

    expect(rows[0]).toMatchObject({ playerId: qb!.id, teamId: null });
  });

  it('come by value, then last name, first name and id, with a rank of index plus one', async () => {
    const [a, b, c] = await playersOf(db, 'team-buf', 'QB');
    await giveStat(db, one.seasonId, a!.id, { passingYards: 500 });
    await giveStat(db, one.seasonId, b!.id, { passingYards: 900 });
    await giveStat(db, one.seasonId, c!.id, { passingYards: 500 });

    const rows = await readCategoryLeaders(db, one.seasonId, 'passingYards');

    const tied = [a!, c!].sort((x, y) => x.lastName.localeCompare(y.lastName, 'en'));
    expect(ids(rows.slice(0, 3))).toEqual([b!.id, tied[0]!.id, tied[1]!.id]);
    expect(rows.map((row) => row.rank)).toEqual(rows.map((_, index) => index + 1));
  });

  it('break a field goal tie on attempts first', async () => {
    const [few] = await playersOf(db, 'team-buf', 'K');
    const [many] = await playersOf(db, 'team-kc', 'K');
    await giveStat(db, one.seasonId, few!.id, { fieldGoalsMade: 3, fieldGoalsAttempted: 4 });
    await giveStat(db, one.seasonId, many!.id, { fieldGoalsMade: 3, fieldGoalsAttempted: 6 });

    const rows = await readCategoryLeaders(db, one.seasonId, 'fieldGoalsMade');

    expect(ids(rows.slice(0, 2))).toEqual([many!.id, few!.id]);
  });

  it("carry the player's photo link", async () => {
    const [qb] = await playersOf(db, 'team-cin', 'QB');
    await giveStat(db, one.seasonId, qb!.id, { passingYards: 10 });
    await db
      .update(players)
      .set({ photoUrl: 'https://example.test/qb.png' })
      .where(eq(players.id, qb!.id));

    const rows = await readCategoryLeaders(db, one.seasonId, 'passingYards');

    expect(rows[0]).toMatchObject({ photoUrl: 'https://example.test/qb.png' });
  });

  it("name the team the player is on in the season's career", async () => {
    const [qb] = await playersOf(db, 'team-cin', 'QB');
    await giveStat(db, one.seasonId, qb!.id, { passingYards: 4100 });
    await giveStat(db, two.seasonId, qb!.id, { passingYards: 90 });
    await db
      .update(careerPlayers)
      .set({ teamId: 'team-buf' })
      .where(and(eq(careerPlayers.careerId, one.id), eq(careerPlayers.playerId, qb!.id)));

    const inOne = await readCategoryLeaders(db, one.seasonId, 'passingYards');
    const inTwo = await readCategoryLeaders(db, two.seasonId, 'passingYards');

    expect(inOne[0]).toMatchObject({ playerId: qb!.id, value: 4100, teamId: 'team-buf' });
    expect(inTwo[0]).toMatchObject({ playerId: qb!.id, value: 90, teamId: 'team-cin' });
  });
});
