import { careerPlayers } from '@endzone/database/schema/careerPlayers';
import { players } from '@endzone/database/schema/players';
import { seasons } from '@endzone/database/schema/seasons';
import { createTestDatabase } from '@endzone/database/testing/testDatabase';
import type { Database } from '@endzone/database/types';
import { and, eq, isNull } from 'drizzle-orm';
import { beforeEach, describe, expect, it } from 'vitest';

import { BASE_ROSTER, rosterOf } from './rosterOf';
import { rosterScopeOfSeason } from './rosterScopeOfSeason';
import { startCareer } from '../../services/career/startCareer';
import { accountForTest } from '../../testing/accountForTest';

let db: Database;

beforeEach(async () => {
  db = await createTestDatabase();
});

async function playerOf(scope: { careerId: string | null }, playerId: string) {
  const roster = rosterOf(db, scope);
  const [row] = await db.select().from(roster).where(eq(roster.id, playerId));
  return row;
}

describe("a career's roster", () => {
  it("reads the career's team and status, while the base and other careers keep theirs", async () => {
    const one = await startCareer(
      db,
      await accountForTest(db, '5c1a0000-0000-4000-8000-0000000000a1'),
      'team-cin'
    );
    const two = await startCareer(
      db,
      await accountForTest(db, '5c1a0000-0000-4000-8000-0000000000a2'),
      'team-cin'
    );
    const [player] = await db.select().from(players).where(eq(players.teamId, 'team-cin')).limit(1);
    await db
      .update(careerPlayers)
      .set({ teamId: 'team-buf', status: 'inactive', salary: 1 })
      .where(and(eq(careerPlayers.careerId, one.id), eq(careerPlayers.playerId, player!.id)));

    expect(await playerOf({ careerId: one.id }, player!.id)).toMatchObject({
      id: player!.id,
      firstName: player!.firstName,
      overallRating: player!.overallRating,
      teamId: 'team-buf',
      status: 'inactive',
      salary: 1,
    });
    expect(await playerOf({ careerId: two.id }, player!.id)).toMatchObject({
      teamId: 'team-cin',
      status: player!.status,
    });
    expect(await playerOf(BASE_ROSTER, player!.id)).toMatchObject({
      teamId: 'team-cin',
      status: player!.status,
    });
  });

  it("carries the player's photo into a career's roster, as the league's players have it", async () => {
    const career = await startCareer(
      db,
      await accountForTest(db, '5c1a0000-0000-4000-8000-0000000000b1'),
      'team-cin'
    );
    const [player] = await db.select().from(players).where(eq(players.teamId, 'team-cin')).limit(1);
    await db
      .update(players)
      .set({ photoUrl: 'https://static.www.nfl.com/image/upload/f_auto,q_auto/league/abc123' })
      .where(eq(players.id, player!.id));

    expect(await playerOf({ careerId: career.id }, player!.id)).toMatchObject({
      photoUrl: 'https://static.www.nfl.com/image/upload/f_auto,q_auto/league/abc123',
    });
    expect(await playerOf(BASE_ROSTER, player!.id)).toMatchObject({
      photoUrl: 'https://static.www.nfl.com/image/upload/f_auto,q_auto/league/abc123',
    });
  });

  it("reads the career's age, experience and rating, and the league's when the row has none", async () => {
    const career = await startCareer(
      db,
      await accountForTest(db, '5c1a0000-0000-4000-8000-0000000000a4'),
      'team-cin'
    );
    const [aged, legacy] = await db
      .select()
      .from(players)
      .where(eq(players.teamId, 'team-cin'))
      .limit(2);
    await db
      .update(careerPlayers)
      .set({ age: 40, experience: 19, overallRating: 51 })
      .where(and(eq(careerPlayers.careerId, career.id), eq(careerPlayers.playerId, aged!.id)));
    // A row the previous release wrote, before these columns existed.
    await db
      .update(careerPlayers)
      .set({ age: null, experience: null, overallRating: null })
      .where(and(eq(careerPlayers.careerId, career.id), eq(careerPlayers.playerId, legacy!.id)));

    expect(await playerOf({ careerId: career.id }, aged!.id)).toMatchObject({
      age: 40,
      experience: 19,
      overallRating: 51,
    });
    expect(await playerOf({ careerId: career.id }, legacy!.id)).toMatchObject({
      age: legacy!.age,
      experience: legacy!.experience,
      overallRating: legacy!.overallRating,
    });
    expect(await playerOf(BASE_ROSTER, aged!.id)).toMatchObject({ age: aged!.age });
  });

  it('keeps a rookie one career generated out of the base roster', async () => {
    const career = await startCareer(
      db,
      await accountForTest(db, '5c1a0000-0000-4000-8000-0000000000a5'),
      'team-cin'
    );
    const [template] = await db.select().from(players).limit(1);
    await db
      .insert(players)
      .values({ ...template!, id: 'rookie-1', careerId: career.id, teamId: null });

    expect(await playerOf(BASE_ROSTER, 'rookie-1')).toBeUndefined();
  });

  it("takes a season's career, and the base roster for the league's own season", async () => {
    const career = await startCareer(
      db,
      await accountForTest(db, '5c1a0000-0000-4000-8000-0000000000a3'),
      'team-cin'
    );
    const [base] = await db.select().from(seasons).where(isNull(seasons.careerId));

    expect(await rosterScopeOfSeason(db, career.seasonId)).toEqual({ careerId: career.id });
    expect(await rosterScopeOfSeason(db, base!.id)).toEqual(BASE_ROSTER);
  });
});
