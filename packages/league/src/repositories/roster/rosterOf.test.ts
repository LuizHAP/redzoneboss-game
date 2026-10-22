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
