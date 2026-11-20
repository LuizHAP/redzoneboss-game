import { careerPlayers } from '@endzone/database/schema/careerPlayers';
import type { Database } from '@endzone/database/types';
import { and, eq } from 'drizzle-orm';
import { beforeEach, describe, expect, it } from 'vitest';

import { makeOffer } from './makeOffer';
import { releasePlayer } from './releasePlayer';

import { getMarketPage } from '@game/server/data/market/getMarketPage';
import type { TeamPlayer } from '@game/server/session/types';
import { dismissCareerForTest } from '@game/server/testing/dismissCareerForTest';
import { openServerTestDatabase } from '@game/server/testing/serverTestDatabase';
import { teamPlayerForTest } from '@game/server/testing/teamPlayerForTest';
import { forgetServerEventsForTest, serverEventsForTest } from '@game/server/testing/testAnalytics';

const NO_FILTERS = { position: null, minOverall: 0, maxAge: null, view: 'all' as const };

describe('offering a free agent a contract', () => {
  let db: Database;
  let player: TeamPlayer;

  async function freeAgent() {
    const [contract] = (await getMarketPage(player, NO_FILTERS)).cap.topSalaries;
    await releasePlayer({ playerId: contract!.playerId });
    forgetServerEventsForTest();
    const [agent] = (await getMarketPage(player, NO_FILTERS)).freeAgents;
    return agent!;
  }

  beforeEach(async () => {
    db = await openServerTestDatabase();
    player = await teamPlayerForTest(db);
  });

  it('signs him at a generous salary, takes the salary off the space and counts it', async () => {
    const agent = await freeAgent();
    const before = await getMarketPage(player, NO_FILTERS);
    const salary = agent.askSalary * 2;

    const result = await makeOffer({ playerId: agent.playerId, salary, years: agent.askYears });

    expect(result).toEqual({
      ok: true,
      data: { accepted: true, salary, years: agent.askYears, squad: 'active' },
    });
    const after = await getMarketPage(player, NO_FILTERS);
    expect(after.cap.space).toBe(before.cap.space - salary);
    expect(after.freeAgents).toEqual([]);
    expect(serverEventsForTest('free_agent_offer_made')).toEqual([
      expect.objectContaining({
        properties: { result: 'accepted', reason: null, position: agent.position },
      }),
    ]);
  });

  it('answers a low offer as data: refused for low interest, the player stays free', async () => {
    const agent = await freeAgent();
    const salary = Math.round(agent.askSalary / 2);

    const result = await makeOffer({ playerId: agent.playerId, salary, years: 1 });

    expect(result).toEqual({ ok: true, data: { accepted: false, reason: 'interest_low' } });
    expect((await getMarketPage(player, NO_FILTERS)).freeAgents).toHaveLength(1);
    expect(serverEventsForTest('free_agent_offer_made')).toEqual([
      expect.objectContaining({
        properties: { result: 'refused', reason: 'interest_low', position: agent.position },
      }),
    ]);
  });

  it('says how much cap space is missing', async () => {
    const agent = await freeAgent();
    const { cap } = await getMarketPage(player, NO_FILTERS);

    const result = await makeOffer({
      playerId: agent.playerId,
      salary: cap.space + 1_000_000,
      years: agent.askYears,
    });

    expect(result).toEqual({
      ok: true,
      data: { accepted: false, reason: 'no_cap_space', missing: 1_000_000 },
    });
  });

  it('refuses a player who is not free, and counts the refusal with no position when unknown', async () => {
    const result = await makeOffer({ playerId: 'nobody', salary: 5_000_000, years: 2 });

    expect(result).toEqual({ ok: true, data: { accepted: false, reason: 'not_free' } });
    expect(serverEventsForTest('free_agent_offer_made')).toEqual([
      expect.objectContaining({
        properties: { result: 'refused', reason: 'not_free', position: 'unknown' },
      }),
    ]);
  });

  it('refuses invalid years and a negative or fractional salary before the league sees them', async () => {
    const agent = await freeAgent();

    expect(await makeOffer({ playerId: agent.playerId, salary: -1, years: 2 })).toMatchObject({
      ok: false,
      error: 'invalid_input',
    });
    expect(
      await makeOffer({ playerId: agent.playerId, salary: 1_000_000.5, years: 2 })
    ).toMatchObject({ ok: false, error: 'invalid_input' });
    expect(await makeOffer({ playerId: agent.playerId, salary: 5_000_000, years: 9 })).toEqual({
      ok: true,
      data: { accepted: false, reason: 'years_invalid' },
    });
    expect(serverEventsForTest('free_agent_offer_made')).toEqual([
      expect.objectContaining({
        properties: { result: 'refused', reason: 'years_invalid', position: agent.position },
      }),
    ]);
  });

  it('turns a dismissed coach away and signs nobody', async () => {
    const agent = await freeAgent();
    await dismissCareerForTest(db, player);

    expect(
      await makeOffer({ playerId: agent.playerId, salary: agent.askSalary * 2, years: 2 })
    ).toMatchObject({ ok: false, error: 'career_dismissed' });
    const [row] = await db
      .select({ status: careerPlayers.status })
      .from(careerPlayers)
      .where(
        and(
          eq(careerPlayers.careerId, player.career.id),
          eq(careerPlayers.playerId, agent.playerId)
        )
      );
    expect(row!.status).toBe('free_agent');
  });

  it('refuses without a session', async () => {
    const { signOutForTest } = await import('@game/server/testing/testSession');
    signOutForTest();

    expect(await makeOffer({ playerId: 'x', salary: 1, years: 1 })).toEqual({
      ok: false,
      error: 'not_signed_in',
    });
  });
});
