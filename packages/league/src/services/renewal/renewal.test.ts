import { careerPlayers } from '@endzone/database/schema/careerPlayers';
import { seasons } from '@endzone/database/schema/seasons';
import { createTestDatabase } from '@endzone/database/testing/testDatabase';
import type { Database } from '@endzone/database/types';
import { and, eq, inArray, sql } from 'drizzle-orm';
import { beforeEach, describe, expect, it } from 'vitest';

import { loadRenewalsBlock } from './loadRenewalsBlock';
import { loadRenewalsPage } from './loadRenewalsPage';
import { offerRenewal } from './offerRenewal';
import { readTeamPlayers } from '../../repositories/market/marketRows';
import { careerSeasonForTest } from '../../testing/careerSeasonForTest';
import type { MarketScope } from '../market/marketContext';

const LONG = 120_000;
let db: Database;
let scope: MarketScope;

beforeEach(async () => {
  db = await createTestDatabase();
  const career = await careerSeasonForTest(db, 'team-gb');
  scope = { careerId: career.id, teamId: 'team-gb', seasonId: career.seasonId };
  await db.update(seasons).set({ status: 'completed' }).where(eq(seasons.id, scope.seasonId));
  await db.execute(sql`update league_rules set salary_cap = salary_cap * 3`);
  const team = await readTeamPlayers(db, scope.careerId, scope.teamId);
  const ids = team
    .filter((p) => p.status === 'active')
    .slice(0, 3)
    .map((p) => p.playerId);
  await db
    .update(careerPlayers)
    .set({ contractYears: 2 })
    .where(eq(careerPlayers.careerId, scope.careerId));
  await db
    .update(careerPlayers)
    .set({ contractYears: 1 })
    .where(and(eq(careerPlayers.careerId, scope.careerId), inArray(careerPlayers.playerId, ids)));
}, LONG);

async function firstRow() {
  const page = (await loadRenewalsPage(db, scope))!;
  return { page, row: page.rows[0]! };
}

describe('loadRenewalsPage', () => {
  it('lists the contracts that end with their asks and next season payroll', async () => {
    const { page } = await firstRow();
    const team = await readTeamPlayers(db, scope.careerId, scope.teamId);
    const continuing = team.filter((p) => p.contractYears > 1).reduce((s, p) => s + p.salary, 0);
    expect(page.rows).toHaveLength(3);
    expect(page.window).toBe('open');
    expect(page.payroll).toBe(continuing);
    expect(page.space).toBe(page.cap - continuing);
    expect(page.rows.every((r) => r.status === 'to_renew' && r.askSalary > 0)).toBe(true);
    expect(page.leavingCount).toBe(3);
  });

  it('has no block for the Central while the season is not complete', async () => {
    await db.update(seasons).set({ status: 'regular' }).where(eq(seasons.id, scope.seasonId));
    expect(await loadRenewalsBlock(db, scope)).toBeNull();
    expect((await loadRenewalsPage(db, scope))?.window).toBe('closed');
  });

  it('is null when nothing ends', async () => {
    await db.update(careerPlayers).set({ contractYears: 2 });
    expect(await loadRenewalsPage(db, scope)).toBeNull();
    expect(await loadRenewalsBlock(db, scope)).toBeNull();
  });
});

describe('offerRenewal', () => {
  it(
    'accepts an offer above the ask and counts it in the next season payroll',
    async () => {
      const { page, row } = await firstRow();
      const salary = Math.ceil(row.askSalary * 1.3);
      const result = await offerRenewal(db, scope, {
        playerId: row.playerId,
        salary,
        years: row.askYears,
      });
      expect(result).toEqual({
        accepted: true,
        salary,
        years: row.askYears,
        space: page.space - salary,
      });
      const after = (await loadRenewalsPage(db, scope))!;
      expect(after.payroll).toBe(page.payroll + salary);
      expect(after.rows.find((r) => r.playerId === row.playerId)).toMatchObject({
        status: 'renewed',
        renewedSalary: salary,
        renewedYears: row.askYears,
      });
      expect(after.renewedCount).toBe(1);
      expect(await loadRenewalsBlock(db, scope)).toMatchObject({
        total: 3,
        renewed: 1,
        leaving: 2,
      });
      const block = (await loadRenewalsBlock(db, scope))!;
      expect(block.leavingPlayers.map((p) => p.playerId)).toEqual(
        after.rows.filter((r) => r.status !== 'renewed').map((r) => r.playerId)
      );
    },
    LONG
  );

  it(
    'refuses a low offer with the interest level, then accepts a better one',
    async () => {
      const { page, row } = await firstRow();
      const low = { playerId: row.playerId, salary: page.minimumSalary, years: row.askYears };
      const first = await offerRenewal(db, scope, low);
      expect(first).toMatchObject({ accepted: false, reason: 'interest_low' });
      expect(await offerRenewal(db, scope, low)).toEqual(first);
      const refused = (await loadRenewalsPage(db, scope))!.rows.find(
        (r) => r.playerId === row.playerId
      );
      expect(refused).toMatchObject({ status: 'refused' });
      expect(['warm', 'cold']).toContain(refused!.refusal);
      const better = await offerRenewal(db, scope, {
        ...low,
        salary: Math.ceil(row.askSalary * 1.3),
      });
      expect(better).toMatchObject({ accepted: true });
      const [saved] = await db
        .select({ refusal: careerPlayers.renewalRefusal })
        .from(careerPlayers)
        .where(
          and(eq(careerPlayers.careerId, scope.careerId), eq(careerPlayers.playerId, row.playerId))
        );
      expect(saved?.refusal).toBeNull();
    },
    LONG
  );

  it(
    'blocks an offer above the next season cap before the player answers',
    async () => {
      const { page, row } = await firstRow();
      await db.execute(
        sql`update league_rules set salary_floor = 1, salary_cap = ${page.payroll + page.minimumSalary - 1}`
      );
      const result = await offerRenewal(db, scope, {
        playerId: row.playerId,
        salary: page.minimumSalary,
        years: 3,
      });
      expect(result).toEqual({ accepted: false, reason: 'no_cap_space', missing: 1 });
      const [saved] = await db
        .select({ refusal: careerPlayers.renewalRefusal })
        .from(careerPlayers)
        .where(
          and(eq(careerPlayers.careerId, scope.careerId), eq(careerPlayers.playerId, row.playerId))
        );
      expect(saved?.refusal).toBeNull();
    },
    LONG
  );

  it(
    'refuses outside the window, for a player not ending, and a second renewal',
    async () => {
      const { row } = await firstRow();
      const offer = {
        playerId: row.playerId,
        salary: Math.ceil(row.askSalary * 1.3),
        years: row.askYears,
      };
      await db.update(seasons).set({ status: 'regular' }).where(eq(seasons.id, scope.seasonId));
      expect(await offerRenewal(db, scope, offer)).toEqual({
        accepted: false,
        reason: 'window_closed',
      });
      await db.update(seasons).set({ status: 'completed' }).where(eq(seasons.id, scope.seasonId));
      const staying = (await readTeamPlayers(db, scope.careerId, scope.teamId)).find(
        (p) => p.contractYears > 1
      )!;
      expect(await offerRenewal(db, scope, { ...offer, playerId: staying.playerId })).toEqual({
        accepted: false,
        reason: 'not_expiring',
      });
      expect(await offerRenewal(db, scope, offer)).toMatchObject({ accepted: true });
      expect(await offerRenewal(db, scope, offer)).toEqual({
        accepted: false,
        reason: 'already_renewed',
      });
    },
    LONG
  );

  it(
    'saves one contract when two offers for the same player arrive together',
    async () => {
      const { row } = await firstRow();
      const offer = {
        playerId: row.playerId,
        salary: Math.ceil(row.askSalary * 1.3),
        years: row.askYears,
      };
      const results = await Promise.all([
        offerRenewal(db, scope, offer),
        offerRenewal(db, scope, offer),
      ]);
      expect(results.filter((r) => r.accepted)).toHaveLength(1);
      expect(results.find((r) => !r.accepted)).toMatchObject({ reason: 'already_renewed' });
    },
    LONG
  );
});
