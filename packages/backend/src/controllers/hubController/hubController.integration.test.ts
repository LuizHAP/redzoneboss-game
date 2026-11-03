import { gameSettings, players } from '@endzone/database/schema/schema';
import { DrizzleLeagueRulesRepository } from '@endzone/league/repositories/leagueRules/drizzleLeagueRulesRepository';
import type { HubGame, HubSnapshot } from '@endzone/shared/types/hub';
import { eq } from 'drizzle-orm';
import request from 'supertest';
import { describe, it, expect, beforeAll } from 'vitest';

import {
  hubApp,
  insertSeason,
  setGames,
  setSeasonStatus,
  setStats,
  type FixtureGame,
} from './hubSeasonFixture';

import type { Database } from '@/db/connection';
import { initTestDatabase } from '@/tests/testDatabase';

const app = hubApp();

async function getHub(teamId: string): Promise<HubSnapshot> {
  const response = await request(app).get(`/api/hub/${teamId}`);
  expect(response.status).toBe(200);
  expect(response.body.success).toBe(true);
  return response.body.data as HubSnapshot;
}

const NFC_NORTH_STATS = [
  { team: 'GB', wins: 3, losses: 3, pointsFor: 150, pointsAgainst: 160 },
  { team: 'DET', wins: 4, losses: 2, pointsFor: 150, pointsAgainst: 120 },
  { team: 'MIN', wins: 3, losses: 3, pointsFor: 140, pointsAgainst: 110 },
  { team: 'CHI', wins: 1, losses: 5, pointsFor: 90, pointsAgainst: 160 },
  { team: 'NO', wins: 2, losses: 4, pointsFor: 100, pointsAgainst: 130 },
];

const SIX_WEEKS_PLAYED: FixtureGame[] = [1, 2, 3, 4, 5, 6].map((week) => ({
  week,
  home: 'GB',
  away: 'CHI',
  status: 'completed',
}));

describe('GET /api/hub/:teamId', () => {
  let db: Database;

  beforeAll(async () => {
    db = await initTestDatabase({ seed: false, referenceData: true });
    await insertSeason(db);
    await setStats(db, NFC_NORTH_STATS);
  }, 60_000);

  it("shows game day with the schedule's current week and the Standings division order", async () => {
    const ids = await setGames(db, [
      ...SIX_WEEKS_PLAYED,
      { week: 7, home: 'GB', away: 'NO' },
      { week: 7, home: 'DET', away: 'MIN' },
      { week: 7, home: 'ATL', away: 'SF', status: 'completed' },
      { week: 8, home: 'CHI', away: 'GB' },
    ]);
    const schedule = await request(app).get('/api/schedule/season/current');
    const standings = await request(app).get('/api/standings');

    const hub = await getHub('team-gb');

    expect(hub.season?.currentWeek).toBe(7);
    expect(hub.season?.currentWeek).toBe(schedule.body.data.currentWeek);
    expect(hub.weekCard?.state).toBe('gameDay');
    expect(hub.weekCard?.game?.id).toBe(ids[6]);
    expect(hub.weekCard?.strength?.home).toBeGreaterThan(0);
    expect(hub.weekCard?.strength?.away).toBeGreaterThan(0);
    expect(hub.weekGames.map((g) => g.id).sort()).toEqual([ids[6], ids[7], ids[8]].sort());

    const serverRows = standings.body.data.standings.NFC.North as Array<{ abbreviation: string }>;
    const serverOrder = serverRows.map((row) => row.abbreviation);
    expect(serverOrder).toEqual(['DET', 'GB', 'MIN', 'CHI']);
    expect(hub.division.map((r) => r.team.abbreviation)).toEqual(serverOrder);
    expect(hub.record.divisionPosition).toBe(2);
  });

  it('sums every player on the roster into the payroll, whatever the status', async () => {
    await setGames(db, SIX_WEEKS_PLAYED);
    const roster = await db.select().from(players).where(eq(players.teamId, 'team-gb'));
    const [target] = roster.filter((p) => p.status === 'active');
    await db.update(players).set({ status: 'injured_reserve' }).where(eq(players.id, target!.id));
    const rules = await new DrizzleLeagueRulesRepository(db).getRules();

    const hub = await getHub('team-gb');

    expect(hub.roster.payroll).toBe(roster.reduce((sum, p) => sum + (p.salary ?? 0), 0));
    expect(hub.roster.salaryCap).toBe(rules.salaryCap);
    expect(hub.roster.salaryFloor).toBe(rules.salaryFloor);
  });

  it("shows in progress while the team's game is being played", async () => {
    await setGames(db, [
      ...SIX_WEEKS_PLAYED,
      { week: 7, home: 'GB', away: 'NO', status: 'in_progress' },
    ]);

    expect((await getHub('team-gb')).weekCard?.state).toBe('inProgress');
  });

  it("shows week done with the result and the next game once the team's game is final", async () => {
    const ids = await setGames(db, [
      ...SIX_WEEKS_PLAYED,
      { week: 7, home: 'GB', away: 'NO', status: 'completed' },
      { week: 7, home: 'DET', away: 'MIN' },
      { week: 8, home: 'CHI', away: 'GB' },
    ]);

    const card = (await getHub('team-gb')).weekCard;

    expect(card).toMatchObject({ state: 'weekDone', strength: null });
    expect(card?.game).toMatchObject({ id: ids[6], status: 'completed' });
    expect(card?.nextGame?.id).toBe(ids[8]);
  });

  it('shows week done with no game in a bye', async () => {
    const ids = await setGames(db, [
      ...SIX_WEEKS_PLAYED,
      { week: 7, home: 'DET', away: 'MIN' },
      { week: 8, home: 'CHI', away: 'GB' },
    ]);

    const card = (await getHub('team-gb')).weekCard;

    expect(card).toMatchObject({ state: 'weekDone', game: null });
    expect(card?.nextGame?.id).toBe(ids[7]);
  });

  it('lets a team with no game this week advance it as a bye', async () => {
    await setGames(db, [...SIX_WEEKS_PLAYED, { week: 7, home: 'DET', away: 'MIN' }]);

    expect((await getHub('team-gb')).weekCard).toMatchObject({
      state: 'weekDone',
      game: null,
      nextGame: null,
      offWeek: 'bye',
      advance: { week: 7, label: 'Advance to week 8' },
    });
  });

  it('shows the playoff game on game day, and the off week to a team without one', async () => {
    await setSeasonStatus(db, 'playoffs', 18);
    await setGames(db, [...SIX_WEEKS_PLAYED, { week: 18, home: 'GB', away: 'DET' }]);

    const gb = await getHub('team-gb');
    const min = await getHub('team-min');
    await setSeasonStatus(db, 'regular');

    expect(gb.season?.status).toBe('playoffs');
    expect(gb.weekCard?.state).toBe('gameDay');
    expect(min.weekCard).toMatchObject({ state: 'weekDone', offWeek: 'missedPlayoffs' });
  });

  it('answers 404 for an unknown team', async () => {
    const response = await request(app).get('/api/hub/team-nope');

    expect(response.status).toBe(404);
    expect(response.body.error.message).toBe('Team not found');
  });

  it("gives every game side the team's record from the standings", async () => {
    await setGames(db, [
      ...SIX_WEEKS_PLAYED,
      { week: 7, home: 'GB', away: 'NO' },
      { week: 7, home: 'DET', away: 'MIN' },
      { week: 8, home: 'CHI', away: 'GB' },
    ]);
    const standings = await request(app).get('/api/standings');
    const rows = Object.values(
      standings.body.data.standings as Record<string, Record<string, Array<{ teamId: string }>>>
    ).flatMap((conference) => Object.values(conference).flat());
    const standingById = new Map(rows.map((r) => [r.teamId, r]));

    const hub = await getHub('team-gb');
    const sides = [...hub.weekGames, ...hub.results, ...hub.upcoming].flatMap((g: HubGame) => [
      g.home,
      g.away,
    ]);

    expect(sides.length).toBeGreaterThan(0);
    for (const side of sides) {
      const { wins, losses, ties } = standingById.get(
        side.team.id
      ) as unknown as HubGame['home']['record'];
      expect(side.record).toEqual({ wins, losses, ties });
    }
  });

  it('keeps at most 5 results, newest first, and at most 5 upcoming games', async () => {
    await setGames(db, [
      ...SIX_WEEKS_PLAYED,
      ...[7, 8, 9, 10, 11, 12, 13].map((week) => ({ week, home: 'MIN', away: 'GB' })),
    ]);

    const hub = await getHub('team-gb');

    expect(hub.results.map((g) => g.week)).toEqual([6, 5, 4, 3, 2]);
    expect(hub.upcoming.map((g) => g.week)).toEqual([7, 8, 9, 10, 11]);
  });
});

describe('GET /api/hub/:teamId with no season', () => {
  beforeAll(async () => {
    const db = await initTestDatabase({ seed: false, referenceData: true });
    await db.delete(gameSettings);
  }, 60_000);

  it('gives a null season and card, empty lists and a zero record', async () => {
    const hub = await getHub('team-gb');

    expect(hub).toMatchObject({
      season: null,
      weekCard: null,
      weekGames: [],
      results: [],
      upcoming: [],
      division: [],
      record: {
        wins: 0,
        losses: 0,
        ties: 0,
        pointsFor: 0,
        pointsAgainst: 0,
        divisionPosition: null,
      },
    });
    expect(hub.team).toMatchObject({ id: 'team-gb', city: 'Green Bay', name: 'Packers' });
    expect(hub.roster.count).toBeGreaterThan(0);
  });
});
