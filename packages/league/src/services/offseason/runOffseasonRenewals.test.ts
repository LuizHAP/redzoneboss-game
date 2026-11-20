import { careerPlayers } from '@endzone/database/schema/careerPlayers';
import { seasons } from '@endzone/database/schema/seasons';
import { createTestDatabase } from '@endzone/database/testing/testDatabase';
import type { Database } from '@endzone/database/types';
import { and, eq, inArray } from 'drizzle-orm';
import { beforeEach, describe, expect, it } from 'vitest';

import { runOffseason } from './runOffseason';
import { readTeamPlayers } from '../../repositories/market/marketRows';
import { careerSeasonForTest } from '../../testing/careerSeasonForTest';

const LONG = 120_000;
let db: Database;
let careerId: string;
let seasonId: string;
let ending: string[];

beforeEach(async () => {
  db = await createTestDatabase();
  const career = await careerSeasonForTest(db, 'team-gb');
  careerId = career.id;
  seasonId = career.seasonId;
  await db.update(seasons).set({ status: 'completed' }).where(eq(seasons.id, seasonId));
  const team = await readTeamPlayers(db, careerId, 'team-gb');
  ending = team
    .filter((p) => p.status === 'active')
    .slice(0, 3)
    .map((p) => p.playerId);
  await db
    .update(careerPlayers)
    .set({ contractYears: 1, salary: 1_000_000 })
    .where(and(eq(careerPlayers.careerId, careerId), inArray(careerPlayers.playerId, ending)));
}, LONG);

async function rowOf(playerId: string) {
  const [row] = await db
    .select()
    .from(careerPlayers)
    .where(and(eq(careerPlayers.careerId, careerId), eq(careerPlayers.playerId, playerId)));
  return row!;
}

describe('the coach renewals when the next season starts', () => {
  it(
    'applies a renewal, frees who was not renewed and clears the pending contract',
    async () => {
      const [renewed, left] = ending as [string, string, string];
      await db
        .update(careerPlayers)
        .set({ renewalSalary: 4_000_000, renewalYears: 4 })
        .where(and(eq(careerPlayers.careerId, careerId), eq(careerPlayers.playerId, renewed)));
      const next = await runOffseason(db, careerId, seasonId, { coachRenewals: 'decided' });

      expect(next.playersLeft).toBeGreaterThanOrEqual(1);
      const renewedRow = await rowOf(renewed);
      if (renewedRow.status !== 'retired') {
        expect(renewedRow).toMatchObject({
          teamId: 'team-gb',
          salary: 4_000_000,
          contractYears: 4,
          renewalSalary: null,
          renewalYears: null,
        });
      }
      const leftRow = await rowOf(left);
      if (leftRow.status !== 'retired') {
        expect(leftRow).toMatchObject({ teamId: null, status: 'free_agent', contractYears: 0 });
      }
    },
    LONG
  );

  it(
    'keeps the automatic renewal when nobody decides',
    async () => {
      const next = await runOffseason(db, careerId, seasonId, { coachRenewals: 'automatic' });
      expect(next.playersLeft).toBe(0);
      for (const id of ending) {
        const row = await rowOf(id);
        if (row.status === 'retired') continue;
        expect(row).toMatchObject({ teamId: 'team-gb', salary: 1_000_000 });
        expect(row.contractYears).toBeGreaterThan(0);
      }
    },
    LONG
  );
});
