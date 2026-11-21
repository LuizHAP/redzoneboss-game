import { careerPlayers } from '@endzone/database/schema/careerPlayers';
import { careerTrades } from '@endzone/database/schema/careerTrades';
import { games } from '@endzone/database/schema/games';
import { seasons } from '@endzone/database/schema/seasons';
import { createTestDatabase } from '@endzone/database/testing/testDatabase';
import type { Database } from '@endzone/database/types';
import { and, eq, sql } from 'drizzle-orm';
import { beforeEach, describe, expect, it } from 'vitest';

import { proposeTrade } from './proposeTrade';
import { readTeamPlayers, type MarketPlayer } from '../../repositories/market/marketRows';
import { insertTrade } from '../../repositories/trade/tradeRows';
import { careerSeasonForTest } from '../../testing/careerSeasonForTest';
import type { MarketScope } from '../market/marketContext';

const LONG = 120_000;
const OTHER = 'team-chi';
let db: Database;
let scope: MarketScope;

beforeEach(async () => {
  db = await createTestDatabase();
  const career = await careerSeasonForTest(db, 'team-gb');
  scope = { careerId: career.id, teamId: 'team-gb', seasonId: career.seasonId };
  await db
    .update(seasons)
    .set({ status: 'regular', currentWeek: 3 })
    .where(eq(seasons.id, scope.seasonId));
  await db.execute(sql`update league_rules set salary_cap = salary_cap * 3`);
}, LONG);

const team = (teamId: string) => readTeamPlayers(db, scope.careerId, teamId);
const active = (players: MarketPlayer[], position: string) =>
  players
    .filter((p) => p.status === 'active' && p.position === position)
    .sort((a, b) => b.overall - a.overall);

async function wideReceivers() {
  const [gb, chi] = await Promise.all([team(scope.teamId), team(OTHER)]);
  return {
    best: active(gb, 'WR')[0]!,
    theirWorst: active(chi, 'WR').at(-1)!,
    theirBest: active(chi, 'WR')[0]!,
    gbWorst: active(gb, 'WR').at(-1)!,
  };
}

async function row(playerId: string) {
  const [found] = await db
    .select()
    .from(careerPlayers)
    .where(and(eq(careerPlayers.careerId, scope.careerId), eq(careerPlayers.playerId, playerId)));
  return found!;
}

describe('proposeTrade', () => {
  it(
    'moves every player with his contract when the other team accepts',
    async () => {
      const { best, theirWorst } = await wideReceivers();
      const result = await proposeTrade(db, scope, {
        teamId: OTHER,
        give: [best.playerId],
        receive: [theirWorst.playerId],
      });
      expect(result).toEqual({ accepted: true });
      expect(await row(best.playerId)).toMatchObject({
        teamId: OTHER,
        salary: best.salary,
        contractYears: best.contractYears,
        isStarter: false,
      });
      expect(await row(theirWorst.playerId)).toMatchObject({
        teamId: scope.teamId,
        salary: theirWorst.salary,
        contractYears: theirWorst.contractYears,
      });
      const trades = await db.select().from(careerTrades);
      expect(trades).toMatchObject([{ proposedBy: 'coach', status: 'accepted', week: 3 }]);
    },
    LONG
  );

  it(
    'refills the starter slot a traded starter leaves',
    async () => {
      const { best, theirWorst } = await wideReceivers();
      await db
        .update(careerPlayers)
        .set({ isStarter: false })
        .where(eq(careerPlayers.careerId, scope.careerId));
      await db
        .update(careerPlayers)
        .set({ isStarter: true })
        .where(
          and(eq(careerPlayers.careerId, scope.careerId), eq(careerPlayers.playerId, best.playerId))
        );
      await proposeTrade(db, scope, {
        teamId: OTHER,
        give: [best.playerId],
        receive: [theirWorst.playerId],
      });
      const starters = (await team(scope.teamId)).filter((p) => p.isStarter && p.position === 'WR');
      expect(starters).toHaveLength(1);
      expect(starters[0]!.playerId).not.toBe(theirWorst.playerId);
    },
    LONG
  );

  it(
    'refuses a poor offer as far, writes nothing and answers the same the second time',
    async () => {
      const { gbWorst, theirBest } = await wideReceivers();
      const request = { teamId: OTHER, give: [gbWorst.playerId], receive: [theirBest.playerId] };
      const first = await proposeTrade(db, scope, request);
      expect(first).toEqual({ accepted: false, reason: 'refused', gap: 'far' });
      expect(await proposeTrade(db, scope, request)).toEqual(first);
      expect((await row(theirBest.playerId)).teamId).toBe(OTHER);
      expect(await db.select().from(careerTrades)).toEqual([]);
    },
    LONG
  );

  it(
    'refuses a trade over either cap without asking the other team',
    async () => {
      const { best, theirWorst } = await wideReceivers();
      await db
        .update(careerPlayers)
        .set({ salary: 10_000_000_000 })
        .where(
          and(eq(careerPlayers.careerId, scope.careerId), eq(careerPlayers.playerId, best.playerId))
        );
      const result = await proposeTrade(db, scope, {
        teamId: OTHER,
        give: [best.playerId],
        receive: [theirWorst.playerId],
      });
      expect(result).toMatchObject({ accepted: false, reason: 'over_cap' });
      expect((await row(best.playerId)).teamId).toBe(scope.teamId);
    },
    LONG
  );

  it(
    'clears the pending renewal of a traded player',
    async () => {
      const { best, theirWorst } = await wideReceivers();
      await db.update(seasons).set({ status: 'completed' }).where(eq(seasons.id, scope.seasonId));
      await db
        .update(careerPlayers)
        .set({ contractYears: 1, renewalSalary: 1_000_000, renewalYears: 2 })
        .where(
          and(eq(careerPlayers.careerId, scope.careerId), eq(careerPlayers.playerId, best.playerId))
        );
      await proposeTrade(db, scope, {
        teamId: OTHER,
        give: [best.playerId],
        receive: [theirWorst.playerId],
      });
      expect(await row(best.playerId)).toMatchObject({
        teamId: OTHER,
        renewalSalary: null,
        renewalYears: null,
      });
    },
    LONG
  );

  it(
    'is closed after week 9 and in the playoffs, and open in the offseason',
    async () => {
      const { best, theirWorst } = await wideReceivers();
      const request = { teamId: OTHER, give: [best.playerId], receive: [theirWorst.playerId] };
      await db.update(seasons).set({ currentWeek: 10 }).where(eq(seasons.id, scope.seasonId));
      expect(await proposeTrade(db, scope, request)).toEqual({
        accepted: false,
        reason: 'window_closed',
      });
      await db
        .update(seasons)
        .set({ status: 'playoffs', currentWeek: 19 })
        .where(eq(seasons.id, scope.seasonId));
      expect(await proposeTrade(db, scope, request)).toEqual({
        accepted: false,
        reason: 'window_closed',
      });
      await db.update(seasons).set({ status: 'completed' }).where(eq(seasons.id, scope.seasonId));
      expect(await proposeTrade(db, scope, request)).toEqual({ accepted: true });
    },
    LONG
  );

  it(
    'refuses while either team plays',
    async () => {
      const { best, theirWorst } = await wideReceivers();
      const [game] = await db
        .select({ id: games.id })
        .from(games)
        .where(and(eq(games.seasonId, scope.seasonId), eq(games.homeTeamId, OTHER)))
        .limit(1);
      await db.update(games).set({ status: 'in_progress' }).where(eq(games.id, game!.id));
      expect(
        await proposeTrade(db, scope, {
          teamId: OTHER,
          give: [best.playerId],
          receive: [theirWorst.playerId],
        })
      ).toEqual({ accepted: false, reason: 'game_in_progress' });
    },
    LONG
  );

  it(
    'saves one trade when two requests send the same player',
    async () => {
      const { best, theirWorst } = await wideReceivers();
      const results = await Promise.all([
        proposeTrade(db, scope, {
          teamId: OTHER,
          give: [best.playerId],
          receive: [theirWorst.playerId],
        }),
        proposeTrade(db, scope, {
          teamId: 'team-det',
          give: [best.playerId],
          receive: [
            (await team('team-det')).find((p) => p.status === 'active' && p.position === 'WR')!
              .playerId,
          ],
        }),
      ]);
      expect(results.filter((r) => r.accepted)).toHaveLength(1);
    },
    LONG
  );

  it(
    'expires a waiting proposal that named a traded player',
    async () => {
      const { best, theirWorst } = await wideReceivers();
      const chi = await team(OTHER);
      const offered = active(chi, 'CB')[0]!;
      const proposalId = await insertTrade(db, {
        careerId: scope.careerId,
        seasonId: scope.seasonId,
        week: 2,
        teamId: OTHER,
        proposedBy: 'ai',
        status: 'pending',
        expiresAfterWeek: 3,
        players: [
          { playerId: offered.playerId, fromTeamId: OTHER },
          { playerId: best.playerId, fromTeamId: scope.teamId },
        ],
      });
      await proposeTrade(db, scope, {
        teamId: OTHER,
        give: [best.playerId],
        receive: [theirWorst.playerId],
      });
      const [proposal] = await db
        .select()
        .from(careerTrades)
        .where(eq(careerTrades.id, proposalId));
      expect(proposal?.status).toBe('expired');
    },
    LONG
  );
});
