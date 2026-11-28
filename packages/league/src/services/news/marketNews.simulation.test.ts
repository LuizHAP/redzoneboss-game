import { careerPlayers } from '@endzone/database/schema/careerPlayers';
import { leagueNews, type LeagueNewsRow } from '@endzone/database/schema/leagueNews';
import { seasons } from '@endzone/database/schema/seasons';
import { createTestDatabase } from '@endzone/database/testing/testDatabase';
import type { Database } from '@endzone/database/types';
import { and, eq } from 'drizzle-orm';
import { beforeAll, describe, expect, it } from 'vitest';

import { careerSeasonForTest } from '../../testing/careerSeasonForTest';
import { autoCompleteDraft } from '../draft/autoCompleteDraft';
import { runWeekMarket } from '../market/runWeekMarket';
import { runOffseason } from '../offseason/runOffseason';

const CAREERS = ['team-kc', 'team-gb', 'team-sf'];
const OFFSEASONS = 4;
const kinds = (rows: LeagueNewsRow[], kind: string) =>
  rows.filter((row) => row.dedupeKey.includes(`:market:${kind}:`));

interface Offseason {
  seasonId: string;
  rows: LeagueNewsRow[];
  weekRows: LeagueNewsRow[];
}

const offseasons: Offseason[] = [];
const wrong: string[] = [];
let db: Database;

async function holder(playerId: string, careerId: string) {
  const [row] = await db
    .select()
    .from(careerPlayers)
    .where(and(eq(careerPlayers.careerId, careerId), eq(careerPlayers.playerId, playerId)));
  return row!;
}

async function newRows(seasonId: string, seen: Set<string>) {
  const rows = await db
    .select()
    .from(leagueNews)
    .where(and(eq(leagueNews.seasonId, seasonId), eq(leagueNews.type, 'market')));
  const fresh = rows.filter((row) => !seen.has(row.id));
  for (const row of fresh) seen.add(row.id);
  return fresh;
}

async function checkOnTeam(rows: LeagueNewsRow[], careerId: string, where: string) {
  for (const row of rows) {
    const [playerId] = row.playerIds as string[];
    const [teamId] = row.teamIds as string[];
    const held = await holder(playerId!, careerId);
    if (held.teamId !== teamId || held.status === 'free_agent')
      wrong.push(`${where}: ${row.title}`);
  }
}

beforeAll(async () => {
  db = await createTestDatabase();
  for (const teamId of CAREERS) {
    const career = await careerSeasonForTest(db, teamId);
    let seasonId = career.seasonId;
    for (let year = 1; year <= OFFSEASONS; year += 1) {
      await db
        .update(seasons)
        .set({ status: 'completed', currentWeek: 23 })
        .where(eq(seasons.id, seasonId));
      const next = await runOffseason(db, career.id, seasonId, { coachRenewals: 'automatic' });
      seasonId = next.seasonId;
      const seen = new Set<string>();
      const opening = await newRows(seasonId, seen);
      await checkOnTeam(kinds(opening, 'renewal'), career.id, `${teamId} year ${year} renewal`);
      await db.transaction((tx) => autoCompleteDraft(tx, career.id, seasonId));
      const draft = await newRows(seasonId, seen);
      await checkOnTeam(draft, career.id, `${teamId} year ${year} draft`);
      const weekRows: LeagueNewsRow[] = [];
      for (let week = 1; week <= 22; week += 1) {
        await db.transaction((tx) => runWeekMarket(tx, seasonId, week));
        const closed = await newRows(seasonId, seen);
        await checkOnTeam(closed, career.id, `${teamId} year ${year} week ${week}`);
        weekRows.push(...closed);
      }
      offseasons.push({ seasonId, rows: [...opening, ...draft], weekRows });
    }
  }
}, 900_000);

describe('the market news of simulated careers', () => {
  it('writes at most 6 signing items in any closed week', () => {
    for (const { weekRows } of offseasons) {
      const perWeek = new Map<number, number>();
      for (const row of kinds(weekRows, 'signing')) {
        perWeek.set(row.week, (perWeek.get(row.week) ?? 0) + 1);
      }
      expect(Math.max(0, ...perWeek.values())).toBeLessThanOrEqual(6);
    }
  });

  it('writes at most 12 renewals, 6 draft signings and 18 importance 3 items in an offseason', () => {
    for (const { rows } of offseasons) {
      expect(kinds(rows, 'renewal').length).toBeLessThanOrEqual(12);
      expect(kinds(rows, 'signing').length).toBeLessThanOrEqual(6);
      expect(rows.filter((row) => row.importance === 3).length).toBeLessThanOrEqual(18);
    }
  });

  it('writes at least one renewal in every offseason and a signing somewhere', () => {
    for (const { rows } of offseasons) expect(kinds(rows, 'renewal').length).toBeGreaterThan(0);
    const signings = offseasons.flatMap(({ rows, weekRows }) =>
      kinds([...rows, ...weekRows], 'signing')
    );
    expect(signings.length).toBeGreaterThan(0);
  });

  it('writes no item twice', () => {
    const keys = offseasons.flatMap(({ rows, weekRows }) =>
      [...rows, ...weekRows].map((row) => row.dedupeKey)
    );
    expect(new Set(keys).size).toBe(keys.length);
  });

  it('names a player who is on that team right after the move', () => {
    expect(wrong).toEqual([]);
  });
});
