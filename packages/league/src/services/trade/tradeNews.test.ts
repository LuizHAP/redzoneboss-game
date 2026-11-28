import { careerPlayers } from '@endzone/database/schema/careerPlayers';
import { leagueNews } from '@endzone/database/schema/leagueNews';
import { seasons } from '@endzone/database/schema/seasons';
import { createTestDatabase } from '@endzone/database/testing/testDatabase';
import type { Database } from '@endzone/database/types';
import { and, eq, inArray, sql } from 'drizzle-orm';
import { beforeEach, describe, expect, it } from 'vitest';

import { answerTradeProposal } from './answerTradeProposal';
import { proposeTrade } from './proposeTrade';
import { readTradeContext } from './tradeContext';
import { readTeamPlayers, type MarketPlayer } from '../../repositories/market/marketRows';
import { insertTrade } from '../../repositories/trade/tradeRows';
import { careerSeasonForTest } from '../../testing/careerSeasonForTest';
import type { MarketScope } from '../market/marketContext';
import { loadNewsPage } from '../news/loadNewsPage';
import { recordTradeNews } from '../news/recordTradeNews';

const LONG = 120_000;
const OTHER = 'team-chi';
let db: Database;
let scope: MarketScope;

async function setWeek(currentWeek: number, status: 'regular' | 'completed' = 'regular') {
  await db.update(seasons).set({ status, currentWeek }).where(eq(seasons.id, scope.seasonId));
}

beforeEach(async () => {
  db = await createTestDatabase();
  const career = await careerSeasonForTest(db, 'team-gb');
  scope = { careerId: career.id, teamId: 'team-gb', seasonId: career.seasonId };
  await setWeek(3);
  await db.execute(sql`update league_rules set salary_cap = salary_cap * 3`);
}, LONG);

const marketRows = () => db.select().from(leagueNews).where(eq(leagueNews.type, 'market'));
const listed = async () =>
  (await loadNewsPage(db, scope.teamId, { type: 'market', page: 1 }, scope.seasonId))!.items;
const receivers = async (teamId: string) =>
  (await readTeamPlayers(db, scope.careerId, teamId))
    .filter((p: MarketPlayer) => p.status === 'active' && p.position === 'WR')
    .sort((a, b) => b.overall - a.overall);

async function wideReceivers() {
  const [gb, chi] = await Promise.all([receivers(scope.teamId), receivers(OTHER)]);
  return { gb, chi };
}

describe('the news of a trade', () => {
  it(
    'writes one row for a coach trade, hidden until its week closes',
    async () => {
      const { gb, chi } = await wideReceivers();
      const give = gb[0]!;
      const receive = chi.at(-1)!;
      await proposeTrade(db, scope, {
        teamId: OTHER,
        give: [give.playerId],
        receive: [receive.playerId],
      });

      const [row] = await marketRows();
      expect(await marketRows()).toHaveLength(1);
      expect(row).toMatchObject({
        week: 3,
        seasonId: scope.seasonId,
        teamIds: ['team-gb', OTHER],
        playerIds: [receive.playerId, give.playerId],
        gameId: null,
      });
      expect(row!.title).toContain(receive.name);
      expect(row!.title).toContain(give.name);
      expect(row!.body).toContain(`${receive.name} (WR, ${receive.overall})`);
      expect(row!.body).toContain(`${give.name} (WR, ${give.overall})`);
      expect(await listed()).toEqual([]);

      await setWeek(4);
      const items = await listed();
      expect(items).toHaveLength(1);
      expect(items[0]).toMatchObject({ yours: true, type: 'market', week: 3 });
    },
    LONG
  );

  it(
    'writes one row for an AI proposal the coach accepts, keyed on the proposal',
    async () => {
      const { gb, chi } = await wideReceivers();
      const proposalId = await insertTrade(db, {
        careerId: scope.careerId,
        seasonId: scope.seasonId,
        week: 3,
        teamId: OTHER,
        proposedBy: 'ai',
        status: 'pending',
        expiresAfterWeek: 4,
        players: [
          { playerId: gb[0]!.playerId, fromTeamId: scope.teamId },
          { playerId: chi.at(-1)!.playerId, fromTeamId: OTHER },
        ],
      });

      expect(await answerTradeProposal(db, scope, proposalId, 'accept')).toEqual({
        answer: 'accepted',
      });

      const rows = await marketRows();
      expect(rows).toHaveLength(1);
      expect(rows[0]!.dedupeKey).toBe(`${scope.seasonId}:3:market:trade:${proposalId}`);
    },
    LONG
  );

  it(
    'writes nothing for a declined, an expired, a refused or an invalid trade',
    async () => {
      const { gb, chi } = await wideReceivers();
      const players = [
        { playerId: gb[0]!.playerId, fromTeamId: scope.teamId },
        { playerId: chi.at(-1)!.playerId, fromTeamId: OTHER },
      ];
      const base = {
        careerId: scope.careerId,
        seasonId: scope.seasonId,
        week: 3,
        teamId: OTHER,
        proposedBy: 'ai' as const,
        status: 'pending' as const,
        expiresAfterWeek: 4,
        players,
      };
      const declined = await insertTrade(db, base);
      await answerTradeProposal(db, scope, declined, 'decline');
      const expiring = await insertTrade(db, base);
      await proposeTrade(db, scope, {
        teamId: OTHER,
        give: [gb[1]!.playerId],
        receive: [chi[0]!.playerId],
      });
      await proposeTrade(db, scope, { teamId: OTHER, give: [], receive: [chi[0]!.playerId] });

      expect(await marketRows()).toEqual([]);
      expect(expiring).not.toBe(declined);
    },
    LONG
  );

  it(
    'lists every player of a two for one in the body',
    async () => {
      const { gb, chi } = await wideReceivers();
      const room = (await readTeamPlayers(db, scope.careerId, OTHER))
        .filter((p) => p.status === 'active' && p.position !== 'WR' && !p.isStarter)
        .slice(0, 3)
        .map((p) => p.playerId);
      await db
        .update(careerPlayers)
        .set({ teamId: null, status: 'free_agent', contractYears: 0 })
        .where(
          and(eq(careerPlayers.careerId, scope.careerId), inArray(careerPlayers.playerId, room))
        );
      const result = await proposeTrade(db, scope, {
        teamId: OTHER,
        give: [gb[0]!.playerId, gb[1]!.playerId],
        receive: [chi.at(-1)!.playerId],
      });
      expect(result).toEqual({ accepted: true });

      const [row] = await marketRows();
      expect(row!.playerIds as string[]).toHaveLength(3);
      for (const player of [gb[0]!, gb[1]!, chi.at(-1)!]) {
        expect(row!.body).toContain(player.name);
      }
    },
    LONG
  );

  it(
    'carries week 0 for a trade made at stored week 1 and lists it at once',
    async () => {
      await setWeek(1);
      const { gb, chi } = await wideReceivers();
      await proposeTrade(db, scope, {
        teamId: OTHER,
        give: [gb[0]!.playerId],
        receive: [chi.at(-1)!.playerId],
      });

      const [row] = await marketRows();
      expect(row!.week).toBe(0);
      expect(await listed()).toHaveLength(1);
    },
    LONG
  );

  it(
    'adds no second row when the same trade is written twice',
    async () => {
      const { gb, chi } = await wideReceivers();
      await proposeTrade(db, scope, {
        teamId: OTHER,
        give: [gb[0]!.playerId],
        receive: [chi.at(-1)!.playerId],
      });
      const context = await readTradeContext(db, scope, OTHER);
      const [first] = await marketRows();
      const tradeId = first!.dedupeKey.split('trade:')[1]!;
      const given = context.other!.players.filter((p) => p.playerId === gb[0]!.playerId);
      const received = context.coach.players.filter((p) => p.playerId === chi.at(-1)!.playerId);

      await recordTradeNews(db, scope, { tradeId, context, given, received });

      expect(await marketRows()).toHaveLength(1);
    },
    LONG
  );
});
