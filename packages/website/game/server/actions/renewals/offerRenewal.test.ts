import { careerPlayers } from '@endzone/database/schema/careerPlayers';
import { seasons } from '@endzone/database/schema/seasons';
import type { Database } from '@endzone/database/types';
import { and, eq, inArray, sql } from 'drizzle-orm';
import { beforeEach, describe, expect, it } from 'vitest';

import { offerRenewal } from './offerRenewal';

import { getRenewalsPage } from '@game/server/data/renewals/getRenewalsPage';
import type { TeamPlayer } from '@game/server/session/types';
import { dismissCareerForTest } from '@game/server/testing/dismissCareerForTest';
import { openServerTestDatabase } from '@game/server/testing/serverTestDatabase';
import { teamPlayerForTest } from '@game/server/testing/teamPlayerForTest';
import { forgetServerEventsForTest, serverEventsForTest } from '@game/server/testing/testAnalytics';

describe('offering a renewal', () => {
  let db: Database;
  let player: TeamPlayer;

  async function endingContracts() {
    await db
      .update(seasons)
      .set({ status: 'completed' })
      .where(eq(seasons.id, player.career.seasonId));
    await db.execute(sql`update league_rules set salary_cap = salary_cap * 3`);
    const mine = await db
      .select({ id: careerPlayers.playerId })
      .from(careerPlayers)
      .where(
        and(
          eq(careerPlayers.careerId, player.career.id),
          eq(careerPlayers.teamId, player.teamId),
          eq(careerPlayers.status, 'active')
        )
      );
    const ids = mine.slice(0, 2).map((row) => row.id);
    await db
      .update(careerPlayers)
      .set({ contractYears: 2 })
      .where(eq(careerPlayers.careerId, player.career.id));
    await db
      .update(careerPlayers)
      .set({ contractYears: 1 })
      .where(
        and(eq(careerPlayers.careerId, player.career.id), inArray(careerPlayers.playerId, ids))
      );
    forgetServerEventsForTest();
    return (await getRenewalsPage(player))!;
  }

  beforeEach(async () => {
    db = await openServerTestDatabase();
    player = await teamPlayerForTest(db);
  });

  it('renews at a generous salary, counts it, and sends the event', async () => {
    const page = await endingContracts();
    const row = page.rows[0]!;
    const salary = Math.ceil(row.askSalary * 1.3);

    const result = await offerRenewal({ playerId: row.playerId, salary, years: row.askYears });

    expect(result).toEqual({
      ok: true,
      data: { accepted: true, salary, years: row.askYears, space: page.space - salary },
    });
    expect((await getRenewalsPage(player))?.renewedCount).toBe(1);
    expect(serverEventsForTest('renewal_offered')).toEqual([
      expect.objectContaining({ properties: { result: 'accepted', interest: null } }),
    ]);
  }, 120_000);

  it('answers a low offer as data with the level, and keeps the player on the list', async () => {
    const page = await endingContracts();
    const row = page.rows[0]!;

    const result = await offerRenewal({
      playerId: row.playerId,
      salary: page.minimumSalary,
      years: row.askYears,
    });

    expect(result).toMatchObject({ ok: true, data: { accepted: false, reason: 'interest_low' } });
    expect((await getRenewalsPage(player))?.rows[0]).toMatchObject({ status: 'refused' });
    expect(serverEventsForTest('renewal_offered')).toEqual([
      expect.objectContaining({
        properties: { result: 'refused', interest: expect.stringMatching(/warm|cold/) },
      }),
    ]);
  }, 120_000);

  it('is invalid outside the window and does not ask the player', async () => {
    const page = await endingContracts();
    await db
      .update(seasons)
      .set({ status: 'regular' })
      .where(eq(seasons.id, player.career.seasonId));

    const result = await offerRenewal({
      playerId: page.rows[0]!.playerId,
      salary: page.rows[0]!.askSalary * 2,
      years: 3,
    });

    expect(result).toEqual({ ok: true, data: { accepted: false, reason: 'window_closed' } });
    expect(serverEventsForTest('renewal_offered')).toEqual([
      expect.objectContaining({ properties: { result: 'invalid', interest: null } }),
    ]);
  }, 120_000);

  it('refuses a dismissed coach', async () => {
    const page = await endingContracts();
    await dismissCareerForTest(db, player);

    const result = await offerRenewal({
      playerId: page.rows[0]!.playerId,
      salary: page.rows[0]!.askSalary * 2,
      years: 3,
    });

    expect(result).toMatchObject({ ok: false, error: 'career_dismissed' });
  }, 120_000);
});
