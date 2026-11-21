import { careerPlayers } from '@endzone/database/schema/careerPlayers';
import { careerTrades } from '@endzone/database/schema/careerTrades';
import { seasons } from '@endzone/database/schema/seasons';
import { createTestDatabase } from '@endzone/database/testing/testDatabase';
import type { Database } from '@endzone/database/types';
import { and, eq } from 'drizzle-orm';
import { beforeEach, describe, expect, it } from 'vitest';

import { answerTradeProposal } from './answerTradeProposal';
import { loadTradeProposalsBlock } from './loadTradeProposalsBlock';
import { loadTradesPage } from './loadTradesPage';
import { runWeekTrades } from './runWeekTrades';
import { careerSeasonForTest } from '../../testing/careerSeasonForTest';
import type { MarketScope } from '../market/marketContext';

const LONG = 300_000;
let db: Database;
let scope: MarketScope;

beforeEach(async () => {
  db = await createTestDatabase();
  const career = await careerSeasonForTest(db, 'team-gb');
  scope = { careerId: career.id, teamId: 'team-gb', seasonId: career.seasonId };
  await db
    .update(seasons)
    .set({ status: 'regular', currentWeek: 2 })
    .where(eq(seasons.id, scope.seasonId));
}, LONG);

const pending = () =>
  db
    .select()
    .from(careerTrades)
    .where(and(eq(careerTrades.careerId, scope.careerId), eq(careerTrades.status, 'pending')));

// The proposals of a week depend on the career's seed: close weeks until one comes.
async function firstProposals() {
  for (let week = 1; week < 9; week += 1) {
    await db
      .update(seasons)
      .set({ currentWeek: week + 1 })
      .where(eq(seasons.id, scope.seasonId));
    if ((await runWeekTrades(db, scope.seasonId, week)) > 0) return { week, rows: await pending() };
  }
  throw new Error('no proposal in eight weeks');
}

async function teamOf(playerId: string) {
  const [row] = await db
    .select({ teamId: careerPlayers.teamId })
    .from(careerPlayers)
    .where(and(eq(careerPlayers.careerId, scope.careerId), eq(careerPlayers.playerId, playerId)));
  return row?.teamId;
}

describe('runWeekTrades', () => {
  it(
    'makes proposals that expire after the next week and none from the deadline on',
    async () => {
      const { week, rows } = await firstProposals();
      expect(rows.every((r) => r.proposedBy === 'ai' && r.expiresAfterWeek === week + 1)).toBe(
        true
      );
      expect(new Set(rows.map((r) => r.teamId)).size).toBe(rows.length);
      await runWeekTrades(db, scope.seasonId, week + 1);
      const ids = new Set(rows.map((r) => r.id));
      expect((await pending()).filter((r) => ids.has(r.id))).toEqual([]);
      await runWeekTrades(db, scope.seasonId, 9);
      expect(await pending()).toEqual([]);
      expect(await runWeekTrades(db, scope.seasonId, 10)).toBe(0);
    },
    LONG
  );

  it(
    'shows the waiting proposals in the Trades tab and the Central',
    async () => {
      const { rows } = await firstProposals();
      const page = await loadTradesPage(db, scope, null);
      expect(page.proposals).toHaveLength(rows.length);
      expect(page.partners).toHaveLength(31);
      expect(page.partner.teamId).toBe(page.partners[0]!.teamId);
      const block = await loadTradeProposalsBlock(db, scope);
      expect(block?.count).toBe(rows.length);
    },
    LONG
  );
});

describe('answerTradeProposal', () => {
  it(
    'moves the players on accept and removes the proposal on decline',
    async () => {
      await firstProposals();
      const page = await loadTradesPage(db, scope, null);
      const [first, second] = page.proposals;
      expect(await answerTradeProposal(db, scope, first!.proposalId, 'accept')).toEqual({
        answer: 'accepted',
      });
      expect(await teamOf(first!.receive.playerId)).toBe(scope.teamId);
      expect(await teamOf(first!.give.playerId)).toBe(first!.team.teamId);
      expect(await answerTradeProposal(db, scope, first!.proposalId, 'accept')).toEqual({
        answer: 'invalid',
        reason: 'not_pending',
      });
      if (second !== undefined) {
        expect(await answerTradeProposal(db, scope, second.proposalId, 'decline')).toEqual({
          answer: 'declined',
        });
        expect(await teamOf(second.give.playerId)).toBe(scope.teamId);
      }
    },
    LONG
  );

  it(
    'refuses an accept after the deadline and declines the proposal',
    async () => {
      await firstProposals();
      const [proposal] = await pending();
      await db.update(seasons).set({ currentWeek: 10 }).where(eq(seasons.id, scope.seasonId));
      expect(await answerTradeProposal(db, scope, proposal!.id, 'accept')).toEqual({
        answer: 'invalid',
        reason: 'window_closed',
      });
      expect(await loadTradeProposalsBlock(db, scope)).toBeNull();
    },
    LONG
  );
});
