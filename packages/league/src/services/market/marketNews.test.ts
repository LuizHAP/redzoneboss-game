import { careerPlayers } from '@endzone/database/schema/careerPlayers';
import { leagueNews, type LeagueNewsRow } from '@endzone/database/schema/leagueNews';
import { seasons } from '@endzone/database/schema/seasons';
import { createTestDatabase } from '@endzone/database/testing/testDatabase';
import type { Database } from '@endzone/database/types';
import { and, eq, inArray, sql } from 'drizzle-orm';
import { beforeEach, describe, expect, it } from 'vitest';

import { makeOffer } from './makeOffer';
import type { MarketScope } from './marketContext';
import { releasePlayer } from './releasePlayer';
import { runAiMarket } from './runAiMarket';
import { DrizzleLeagueRulesRepository } from '../../repositories/leagueRules/drizzleLeagueRulesRepository';
import { freePlayers, readLeaguePlayers } from '../../repositories/market/marketRows';
import { careerSeasonForTest } from '../../testing/careerSeasonForTest';
import { autoCompleteDraft } from '../draft/autoCompleteDraft';
import { fillMinimumActive } from '../draft/fillMinimumActive';
import { fillRequiredPositions } from '../draft/fillRequiredPositions';
import { loadNewsPage } from '../news/loadNewsPage';
import { runOffseason } from '../offseason/runOffseason';

const LONG = 120_000;
const COACH = 'team-gb';
let db: Database;
let scope: MarketScope;

beforeEach(async () => {
  db = await createTestDatabase();
  const career = await careerSeasonForTest(db, COACH);
  scope = { careerId: career.id, teamId: COACH, seasonId: career.seasonId };
  await db.execute(sql`update league_rules set salary_cap = salary_cap * 3`);
}, LONG);

const marketRows = (seasonId = scope.seasonId) =>
  db
    .select()
    .from(leagueNews)
    .where(and(eq(leagueNews.type, 'market'), eq(leagueNews.seasonId, seasonId)));

async function setClock(currentWeek: number, status: 'regular' | 'completed' = 'regular') {
  await db.update(seasons).set({ status, currentWeek }).where(eq(seasons.id, scope.seasonId));
}

async function makeRoomOnAiTeams() {
  await db.execute(sql`
    update career_players cp
    set team_id = null, status = 'free_agent', contract_years = 0, is_starter = false
    from (
      select player_id,
        row_number() over (partition by team_id order by salary asc, player_id) as rn
      from career_players
      where career_id = ${scope.careerId} and status = 'active' and team_id <> ${COACH}
    ) ranked
    where cp.career_id = ${scope.careerId} and cp.player_id = ranked.player_id and ranked.rn <= 3
  `);
}

async function eliteFreeAgents(overall: number, positions: string[], from = 'team-kc') {
  const league = await readLeaguePlayers(db, scope.careerId);
  const ids = positions.map(
    (position) =>
      league.find((p) => p.teamId === from && p.position === position && p.status === 'active')!
        .playerId
  );
  await freePlayers(db, scope.careerId, ids);
  await db
    .update(careerPlayers)
    .set({ overallRating: overall })
    .where(and(eq(careerPlayers.careerId, scope.careerId), inArray(careerPlayers.playerId, ids)));
  return ids;
}

async function rowOf(playerId: string) {
  const [row] = await db
    .select()
    .from(careerPlayers)
    .where(and(eq(careerPlayers.careerId, scope.careerId), eq(careerPlayers.playerId, playerId)));
  return row!;
}

async function closeWeeksUntilNews(week: number): Promise<LeagueNewsRow[]> {
  for (let key = 0; key < 12; key += 1) {
    await runAiMarket(db, scope.careerId, COACH, `t${key}`, { seasonId: scope.seasonId, week });
    const rows = await marketRows();
    if (rows.length > 0) return rows;
  }
  throw new Error('the AI signed nobody in twelve runs');
}

describe('the news of the AI market', () => {
  it(
    'writes a row for each relevant signing, naming the team and player that moved',
    async () => {
      await makeRoomOnAiTeams();
      await eliteFreeAgents(95, ['WR', 'RB', 'TE', 'CB', 'DT', 'OLB', 'FS', 'DE']);
      const rows = await closeWeeksUntilNews(3);

      expect(rows.length).toBeLessThanOrEqual(6);
      for (const row of rows) {
        const [playerId] = row.playerIds as string[];
        const [teamId] = row.teamIds as string[];
        expect(row.week).toBe(3);
        expect(row.importance).toBe(3);
        expect(teamId).not.toBe(COACH);
        expect(await rowOf(playerId!)).toMatchObject({ teamId, status: 'active' });
      }
    },
    LONG
  );

  it(
    'writes the signings of the draft at week 0 and lists them when the season opens',
    async () => {
      await setClock(22, 'completed');
      await eliteFreeAgents(95, ['WR', 'RB', 'TE', 'CB', 'DT', 'OLB', 'FS', 'DE']);
      const next = await runOffseason(db, scope.careerId, scope.seasonId, {
        coachRenewals: 'automatic',
      });
      const before = await marketRows(next.seasonId);
      await db.transaction((tx) => autoCompleteDraft(tx, scope.careerId, next.seasonId));

      const signings = (await marketRows(next.seasonId)).filter((row) =>
        row.dedupeKey.includes(':market:signing:')
      );
      expect(before.filter((row) => row.dedupeKey.includes(':market:signing:'))).toEqual([]);
      expect(signings.length).toBeGreaterThan(0);
      expect(signings.every((row) => row.week === 0)).toBe(true);
      const page = await loadNewsPage(db, COACH, { type: 'market', page: 1 }, next.seasonId);
      expect(page!.items.length).toBeGreaterThan(0);
    },
    LONG
  );

  it(
    'writes nothing for the roster fillers of the draft',
    async () => {
      const [kicker] = await eliteFreeAgents(95, ['K']);
      const rules = await new DrizzleLeagueRulesRepository(db).getRules();

      await fillRequiredPositions(db, scope.careerId, rules, COACH);
      await fillMinimumActive(db, scope.careerId, rules, COACH);

      expect((await rowOf(kicker!)).teamId).not.toBeNull();
      expect(await marketRows()).toEqual([]);
    },
    LONG
  );

  it(
    'writes the AI rows only for teams other than the coach',
    async () => {
      await makeRoomOnAiTeams();
      await eliteFreeAgents(95, ['WR', 'RB', 'TE', 'CB', 'DT', 'OLB', 'FS', 'DE']);
      const rows = await closeWeeksUntilNews(3);

      for (const row of rows) expect(row.teamIds).not.toContain(COACH);
    },
    LONG
  );
});

describe('the news of the coach signings', () => {
  async function agentForGb(overall: number, position = 'WR') {
    const [playerId] = await eliteFreeAgents(overall, [position]);
    const gbPlayer = (await readLeaguePlayers(db, scope.careerId)).find(
      (p) => p.teamId === COACH && p.position === 'K' && p.status === 'active'
    )!;
    await releasePlayer(db, scope, gbPlayer.playerId);
    return playerId!;
  }
  const offer = (playerId: string) => ({ playerId, salary: 40_000_000, years: 3 });

  it(
    'writes one row for a signing who would start, hidden until its week closes',
    async () => {
      await setClock(4);
      const playerId = await agentForGb(88);

      expect((await makeOffer(db, scope, offer(playerId))).accepted).toBe(true);

      const [row] = await marketRows();
      expect(await marketRows()).toHaveLength(1);
      expect(row).toMatchObject({
        week: 4,
        importance: 2,
        teamIds: [COACH],
        playerIds: [playerId],
      });
      expect(
        (await loadNewsPage(db, COACH, { type: 'market', page: 1 }, scope.seasonId))!.items
      ).toEqual([]);
      await setClock(5);
      expect(
        (await loadNewsPage(db, COACH, { type: 'market', page: 1 }, scope.seasonId))!.items
      ).toHaveLength(1);
    },
    LONG
  );

  it(
    'carries week 0 for a signing made at stored week 1',
    async () => {
      await setClock(1);
      const playerId = await agentForGb(90);
      await makeOffer(db, scope, offer(playerId));

      expect((await marketRows())[0]).toMatchObject({ week: 0 });
    },
    LONG
  );

  it(
    'writes nothing for a refused offer or a signing who would not start',
    async () => {
      const refused = await agentForGb(90);
      expect(await makeOffer(db, scope, { playerId: refused, salary: 1, years: 1 })).toMatchObject({
        accepted: false,
      });
      const [bench] = await eliteFreeAgents(70, ['TE'], 'team-chi');
      await makeOffer(db, scope, offer(bench!));

      expect(await marketRows()).toEqual([]);
    },
    LONG
  );

  it(
    'adds no second row for the same signing written twice',
    async () => {
      const playerId = await agentForGb(90);
      await makeOffer(db, scope, offer(playerId));
      const [first] = await marketRows();

      await db
        .insert(leagueNews)
        .values({ ...first!, id: crypto.randomUUID() })
        .onConflictDoNothing();

      expect(await marketRows()).toHaveLength(1);
    },
    LONG
  );
});
