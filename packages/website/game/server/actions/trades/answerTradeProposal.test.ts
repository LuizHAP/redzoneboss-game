import { careerPlayers } from '@endzone/database/schema/careerPlayers';
import type { Database } from '@endzone/database/types';
import { insertTrade } from '@endzone/league/repositories/trade/tradeRows';
import { and, eq } from 'drizzle-orm';
import { beforeEach, describe, expect, it } from 'vitest';

import { answerTradeProposal } from './answerTradeProposal';

import { getTradesPage } from '@game/server/data/market/getTradesPage';
import type { TeamPlayer } from '@game/server/session/types';
import { openServerTestDatabase } from '@game/server/testing/serverTestDatabase';
import { teamPlayerForTest } from '@game/server/testing/teamPlayerForTest';
import { serverEventsForTest } from '@game/server/testing/testAnalytics';

describe("answering another team's trade proposal", () => {
  let db: Database;
  let player: TeamPlayer;

  beforeEach(async () => {
    db = await openServerTestDatabase();
    player = await teamPlayerForTest(db);
  });

  async function proposal() {
    const page = await getTradesPage(player, null);
    const give = page.coach.players.find((p) => p.status === 'active' && p.position === 'WR')!;
    const receive = page.partner.players.find((p) => p.status === 'active' && p.position === 'WR')!;
    const id = await insertTrade(db, {
      careerId: player.career.id,
      seasonId: player.career.seasonId,
      week: 1,
      teamId: page.partner.teamId,
      proposedBy: 'ai',
      status: 'pending',
      expiresAfterWeek: 2,
      players: [
        { playerId: receive.playerId, fromTeamId: page.partner.teamId },
        { playerId: give.playerId, fromTeamId: player.teamId },
      ],
    });
    return { id, give, receive, teamId: page.partner.teamId };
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

  it('moves both players on accept and counts the answer', async () => {
    const { id, give, receive, teamId } = await proposal();

    expect(await answerTradeProposal({ proposalId: id, answer: 'accept' })).toEqual({
      ok: true,
      data: { answer: 'accepted' },
    });
    expect(await teamOf(give.playerId)).toBe(teamId);
    expect(await teamOf(receive.playerId)).toBe(player.teamId);
    expect((await getTradesPage(player, null)).proposals).toEqual([]);
    expect(serverEventsForTest('trade_proposal_answered')).toEqual([
      expect.objectContaining({ properties: { answer: 'accepted' } }),
    ]);
  });

  it('removes it on decline and moves nobody', async () => {
    const { id, give } = await proposal();

    expect(await answerTradeProposal({ proposalId: id, answer: 'decline' })).toEqual({
      ok: true,
      data: { answer: 'declined' },
    });
    expect(await teamOf(give.playerId)).toBe(player.teamId);
    expect(await answerTradeProposal({ proposalId: id, answer: 'accept' })).toEqual({
      ok: true,
      data: { answer: 'invalid', reason: 'not_pending' },
    });
  });

  it('refuses an id that is not a proposal before the league sees it', async () => {
    expect(await answerTradeProposal({ proposalId: 'nope', answer: 'accept' })).toMatchObject({
      ok: false,
      error: 'invalid_input',
    });
  });
});
