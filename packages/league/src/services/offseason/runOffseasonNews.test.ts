import { careerPlayers } from '@endzone/database/schema/careerPlayers';
import { leagueNews } from '@endzone/database/schema/leagueNews';
import { seasons } from '@endzone/database/schema/seasons';
import { createTestDatabase } from '@endzone/database/testing/testDatabase';
import type { Database } from '@endzone/database/types';
import { and, eq, inArray, sql } from 'drizzle-orm';
import { beforeEach, describe, expect, it } from 'vitest';

import { runOffseason } from './runOffseason';
import { freePlayers, readLeaguePlayers } from '../../repositories/market/marketRows';
import { careerSeasonForTest } from '../../testing/careerSeasonForTest';
import { makeOffer } from '../market/makeOffer';
import type { MarketScope } from '../market/marketContext';
import { releasePlayer } from '../market/releasePlayer';
import { loadNewsPage } from '../news/loadNewsPage';
import { proposeTrade } from '../trade/proposeTrade';

const LONG = 300_000;
const COACH = 'team-gb';
let db: Database;
let scope: MarketScope;

beforeEach(async () => {
  db = await createTestDatabase();
  const career = await careerSeasonForTest(db, COACH);
  scope = { careerId: career.id, teamId: COACH, seasonId: career.seasonId };
  await db
    .update(seasons)
    .set({ status: 'completed', currentWeek: 22 })
    .where(eq(seasons.id, scope.seasonId));
  await db.execute(sql`update league_rules set salary_cap = salary_cap * 3`);
}, LONG);

const marketRows = (seasonId: string) =>
  db
    .select()
    .from(leagueNews)
    .where(and(eq(leagueNews.type, 'market'), eq(leagueNews.seasonId, seasonId)));
const renewals = async (seasonId: string) =>
  (await marketRows(seasonId)).filter((row) => row.dedupeKey.includes(':market:renewal:'));

async function startersEnding(teamId: string, count: number, overall = 99, isStarter = true) {
  const ids = (await readLeaguePlayers(db, scope.careerId))
    .filter((p) => p.teamId === teamId && p.status === 'active' && p.position !== 'K')
    .sort((a, b) => a.playerId.localeCompare(b.playerId))
    .slice(0, count)
    .map((p) => p.playerId);
  await db
    .update(careerPlayers)
    .set({ overallRating: overall, contractYears: 1, isStarter, age: 24, salary: 1_000_000 })
    .where(and(eq(careerPlayers.careerId, scope.careerId), inArray(careerPlayers.playerId, ids)));
  return ids;
}

describe('the renewal news of the offseason', () => {
  it(
    'writes a week 0 row of the new season for a renewed AI starter of 88 or more',
    async () => {
      const ids = await startersEnding('team-kc', 3);
      const next = await runOffseason(db, scope.careerId, scope.seasonId, {
        coachRenewals: 'automatic',
      });

      const rows = (await renewals(next.seasonId)).filter((row) =>
        ids.includes((row.playerIds as string[])[0]!)
      );
      expect(rows.length).toBeGreaterThanOrEqual(1);
      for (const row of rows) {
        expect(row).toMatchObject({ week: 0, teamIds: ['team-kc'] });
        expect(row.title).toContain('Chiefs re-sign');
        expect(row.body).toMatch(/renewed for \d+ more years?\.$/);
      }
    },
    LONG
  );

  it(
    'writes nothing for a starter under 88 or a bench player',
    async () => {
      const low = await startersEnding('team-kc', 3, 60);
      const bench = await startersEnding('team-chi', 3, 99, false);
      const next = await runOffseason(db, scope.careerId, scope.seasonId, {
        coachRenewals: 'automatic',
      });

      const named = (await renewals(next.seasonId)).map((row) => (row.playerIds as string[])[0]!);
      expect(named.filter((id) => low.includes(id) || bench.includes(id))).toEqual([]);
    },
    LONG
  );

  it(
    'writes the coach renewals he agreed and none for the player who leaves',
    async () => {
      const [kept, left] = await startersEnding(COACH, 2);
      await db
        .update(careerPlayers)
        .set({ renewalSalary: 4_000_000, renewalYears: 4 })
        .where(and(eq(careerPlayers.careerId, scope.careerId), eq(careerPlayers.playerId, kept!)));
      const next = await runOffseason(db, scope.careerId, scope.seasonId, {
        coachRenewals: 'decided',
      });

      const named = (await renewals(next.seasonId)).map((row) => (row.playerIds as string[])[0]);
      expect(named).not.toContain(left);
      const keptRow = (await renewals(next.seasonId)).find(
        (row) => (row.playerIds as string[])[0] === kept
      );
      expect(keptRow!.teamIds).toContain(COACH);
      expect(keptRow!.body).toContain('4 more years');
    },
    LONG
  );

  it(
    'counts the coach renewal as news in automatic mode like an AI team does',
    async () => {
      const ids = await startersEnding(COACH, 3);
      const next = await runOffseason(db, scope.careerId, scope.seasonId, {
        coachRenewals: 'automatic',
      });

      const rows = (await renewals(next.seasonId)).filter((row) =>
        ids.includes((row.playerIds as string[])[0]!)
      );
      expect(rows.length).toBeGreaterThanOrEqual(1);
      expect(rows.every((row) => (row.teamIds as string[]).includes(COACH))).toBe(true);
    },
    LONG
  );

  it(
    'keeps the 12 highest of more than 12',
    async () => {
      const ids = [
        ...(await startersEnding('team-kc', 10)),
        ...(await startersEnding('team-chi', 10)),
      ];
      const next = await runOffseason(db, scope.careerId, scope.seasonId, {
        coachRenewals: 'automatic',
      });

      const rows = await renewals(next.seasonId);
      expect(ids).toHaveLength(20);
      expect(rows).toHaveLength(12);
    },
    LONG
  );
});

describe('the moves of the coach after the final', () => {
  async function coachMoves() {
    const league = await readLeaguePlayers(db, scope.careerId);
    const give = league.find(
      (p) => p.teamId === COACH && p.position === 'WR' && p.status === 'active'
    )!;
    const receive = league
      .filter((p) => p.teamId === 'team-chi' && p.position === 'WR' && p.status === 'active')
      .sort((a, b) => a.overall - b.overall)[0]!;
    const trade = await proposeTrade(db, scope, {
      teamId: 'team-chi',
      give: [give.playerId],
      receive: [receive.playerId],
    });
    const [agent] = league.filter(
      (p) => p.teamId === 'team-kc' && p.position === 'TE' && p.status === 'active'
    );
    await freePlayers(db, scope.careerId, [agent!.playerId]);
    await db
      .update(careerPlayers)
      .set({ overallRating: 95 })
      .where(
        and(eq(careerPlayers.careerId, scope.careerId), eq(careerPlayers.playerId, agent!.playerId))
      );
    const spot = league.find(
      (p) => p.teamId === COACH && p.position === 'K' && p.status === 'active'
    )!;
    await releasePlayer(db, scope, spot.playerId);
    const offer = await makeOffer(db, scope, {
      playerId: agent!.playerId,
      salary: 40_000_000,
      years: 3,
    });
    return { trade, offer };
  }

  it(
    'are held in the finished season and arrive in the next one at week 0',
    async () => {
      const { trade, offer } = await coachMoves();
      expect(trade).toEqual({ accepted: true });
      expect(offer.accepted).toBe(true);

      const held = await marketRows(scope.seasonId);
      expect(held.map((row) => row.week)).toEqual([22, 22]);
      expect(
        (await loadNewsPage(db, COACH, { type: 'market', page: 1 }, scope.seasonId))!.items
      ).toEqual([]);

      const next = await runOffseason(db, scope.careerId, scope.seasonId, {
        coachRenewals: 'automatic',
      });

      expect(await marketRows(scope.seasonId)).toEqual([]);
      const carried = (await marketRows(next.seasonId)).filter((row) =>
        held.some((old) => old.id === row.id)
      );
      expect(carried).toHaveLength(2);
      for (const row of carried) {
        expect(row.week).toBe(0);
        expect(row.dedupeKey.startsWith(`${next.seasonId}:0:market:`)).toBe(true);
      }
      await db.update(seasons).set({ currentWeek: 1 }).where(eq(seasons.id, next.seasonId));
      const items = (await loadNewsPage(db, COACH, { type: 'market', page: 1 }, next.seasonId))!
        .items;
      expect(items.map((item) => item.id)).toEqual(
        expect.arrayContaining(carried.map((r) => r.id))
      );
    },
    LONG
  );

  it(
    'writes and moves nothing on a second start of the same offseason',
    async () => {
      await coachMoves();
      const first = await runOffseason(db, scope.careerId, scope.seasonId, {
        coachRenewals: 'automatic',
      });
      const before = (await marketRows(first.seasonId)).map((row) => row.id).sort();

      const second = await runOffseason(db, scope.careerId, scope.seasonId, {
        coachRenewals: 'automatic',
      });

      expect(second).toMatchObject({ seasonId: first.seasonId, opened: false });
      expect((await marketRows(first.seasonId)).map((row) => row.id).sort()).toEqual(before);
      expect(await marketRows(scope.seasonId)).toEqual([]);
    },
    LONG
  );
});
