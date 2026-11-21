import { careerPlayers } from '@endzone/database/schema/careerPlayers';
import type { Database } from '@endzone/database/types';
import type { TradePlayerRow } from '@endzone/shared/types/trade';
import { and, eq } from 'drizzle-orm';
import { beforeEach, describe, expect, it } from 'vitest';

import { proposeTrade } from './proposeTrade';

import { getTradesPage } from '@game/server/data/market/getTradesPage';
import type { TeamPlayer } from '@game/server/session/types';
import { dismissCareerForTest } from '@game/server/testing/dismissCareerForTest';
import { openServerTestDatabase } from '@game/server/testing/serverTestDatabase';
import { teamPlayerForTest } from '@game/server/testing/teamPlayerForTest';
import { serverEventsForTest } from '@game/server/testing/testAnalytics';

const byRating = (players: TradePlayerRow[], position: string) =>
  players
    .filter((p) => p.position === position && p.status === 'active')
    .sort((a, b) => b.overall - a.overall);

describe('proposing a trade', () => {
  let db: Database;
  let player: TeamPlayer;

  beforeEach(async () => {
    db = await openServerTestDatabase();
    player = await teamPlayerForTest(db);
  });

  async function receivers() {
    const page = await getTradesPage(player, null);
    return {
      teamId: page.partner.teamId,
      ourBest: byRating(page.coach.players, 'WR')[0]!,
      ourWorst: byRating(page.coach.players, 'WR').at(-1)!,
      theirBest: byRating(page.partner.players, 'WR')[0]!,
      theirWorst: byRating(page.partner.players, 'WR').at(-1)!,
    };
  }

  async function teamOf(playerId: string) {
    const [row] = await db
      .select({ teamId: careerPlayers.teamId })
      .from(careerPlayers)
      .where(
        and(eq(careerPlayers.careerId, player.career.id), eq(careerPlayers.playerId, playerId))
      );
    return row?.teamId;
  }

  it('closes a trade the other team wants and counts it', async () => {
    const { teamId, ourBest, theirWorst } = await receivers();

    const result = await proposeTrade({
      teamId,
      give: [ourBest.playerId],
      receive: [theirWorst.playerId],
    });

    expect(result).toEqual({ ok: true, data: { accepted: true } });
    expect(await teamOf(ourBest.playerId)).toBe(teamId);
    expect(await teamOf(theirWorst.playerId)).toBe(player.teamId);
    expect(serverEventsForTest('trade_proposed')).toEqual([
      expect.objectContaining({
        properties: {
          result: 'accepted',
          reason: null,
          gap: null,
          players_given: 1,
          players_received: 1,
        },
      }),
    ]);
  });

  it('answers a poor trade as data with how far it is', async () => {
    const { teamId, ourWorst, theirBest } = await receivers();

    const result = await proposeTrade({
      teamId,
      give: [ourWorst.playerId],
      receive: [theirBest.playerId],
    });

    expect(result).toEqual({ ok: true, data: { accepted: false, reason: 'refused', gap: 'far' } });
    expect(serverEventsForTest('trade_proposed')).toEqual([
      expect.objectContaining({
        properties: expect.objectContaining({ result: 'refused', reason: null, gap: 'far' }),
      }),
    ]);
  });

  it('refuses an invalid trade with its reason', async () => {
    const { theirWorst } = await receivers();

    const result = await proposeTrade({
      teamId: player.teamId,
      give: [theirWorst.playerId],
      receive: [theirWorst.playerId],
    });

    expect(result).toEqual({ ok: true, data: { accepted: false, reason: 'same_team' } });
    expect(serverEventsForTest('trade_proposed')).toEqual([
      expect.objectContaining({
        properties: expect.objectContaining({ result: 'invalid', reason: 'same_team' }),
      }),
    ]);
  });

  it('refuses more than ten players a side before the league sees them', async () => {
    const ids = Array.from({ length: 11 }, (_, i) => `p${i}`);
    expect(await proposeTrade({ teamId: 'team-no', give: ids, receive: ['x'] })).toMatchObject({
      ok: false,
      error: 'invalid_input',
    });
  });

  it('turns a dismissed coach away', async () => {
    const { teamId, ourBest, theirWorst } = await receivers();
    await dismissCareerForTest(db, player);

    expect(
      await proposeTrade({ teamId, give: [ourBest.playerId], receive: [theirWorst.playerId] })
    ).toMatchObject({ ok: false, error: 'career_dismissed' });
    expect(await teamOf(ourBest.playerId)).toBe(player.teamId);
  });
});
