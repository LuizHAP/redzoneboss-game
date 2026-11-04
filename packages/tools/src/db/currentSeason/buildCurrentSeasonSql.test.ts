import { games, seasons, teamStats, teams } from '@endzone/database/schema/schema';
import { sql } from 'drizzle-orm';
import { beforeAll, describe, expect, it } from 'vitest';

import { buildCurrentSeasonSql } from './buildCurrentSeasonSql';

import type { Database } from '@/db/connection';
import { initTestDatabase } from '@/tests/testDatabase';

const UUID_V4 = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;

function dayOfWeek(week: number): string {
  return new Date(Date.UTC(2026, 8, 7 + (week - 1) * 7)).toISOString().slice(0, 10);
}

describe('buildCurrentSeasonSql', () => {
  it('builds the same SQL every time, so every environment gets the same schedule', () => {
    expect(buildCurrentSeasonSql()).toBe(buildCurrentSeasonSql());
  });

  it('leaves Math.random as it found it', () => {
    const original = Math.random;

    buildCurrentSeasonSql();

    expect(Math.random).toBe(original);
  });

  it('writes no creation or update time, which would change with every export', () => {
    expect(buildCurrentSeasonSql()).not.toMatch(/"created_at"|"updated_at"/);
  });

  describe('once applied', () => {
    let db: Database;

    beforeAll(async () => {
      db = await initTestDatabase({ seed: false, referenceData: true });
      for (const statement of buildCurrentSeasonSql().split('--> statement-breakpoint')) {
        await db.execute(sql.raw(statement));
      }
    });

    it('holds the 2026 regular season at week 1 of 17, and no other season', async () => {
      const rows = await db
        .select({
          id: seasons.id,
          name: seasons.name,
          year: seasons.year,
          status: seasons.status,
          currentWeek: seasons.currentWeek,
          totalWeeks: seasons.totalWeeks,
          startDate: seasons.startDate,
          endDate: seasons.endDate,
        })
        .from(seasons);

      expect(rows).toEqual([
        {
          id: 'season-2026',
          name: '2026 NFL Season',
          year: 2026,
          status: 'regular',
          currentWeek: 1,
          totalWeeks: 17,
          startDate: '2026-09-07',
          endDate: '2027-02-09',
        },
      ]);
    });

    it('starts every team at zero in the standings', async () => {
      const teamIds = (await db.select({ id: teams.id }).from(teams)).map((team) => team.id);
      const rows = await db.select().from(teamStats);

      expect(rows.map((row) => row.teamId).sort()).toEqual(teamIds.sort());
      for (const row of rows) {
        expect(row).toMatchObject({
          seasonId: 'season-2026',
          wins: 0,
          losses: 0,
          ties: 0,
          pointsFor: 0,
          pointsAgainst: 0,
          divisionRank: null,
          conferenceRank: null,
        });
      }
    });

    it('schedules 256 games over weeks 1 to 16, 16 per team and at most one a week', async () => {
      const rows = await db.select().from(games);
      const gamesPerTeam = new Map<string, number>();
      const teamWeeks = new Set<string>();
      for (const game of rows) {
        for (const teamId of [game.homeTeamId, game.awayTeamId]) {
          gamesPerTeam.set(teamId, (gamesPerTeam.get(teamId) ?? 0) + 1);
          teamWeeks.add(`${teamId}:${game.week}`);
        }
      }

      expect(rows).toHaveLength(256);
      expect(rows.every((game) => game.seasonId === 'season-2026')).toBe(true);
      expect([...new Set(rows.map((game) => game.week))].sort((a, b) => a - b)).toEqual(
        Array.from({ length: 16 }, (_, index) => index + 1)
      );
      expect(gamesPerTeam.size).toBe(32);
      expect([...new Set(gamesPerTeam.values())]).toEqual([16]);
      expect(teamWeeks.size).toBe(512);
    });

    it("leaves each game unplayed, at the home team's stadium, on its week's Monday", async () => {
      const stadiumOf = new Map(
        (await db.select({ id: teams.id, stadiumId: teams.stadiumId }).from(teams)).map((team) => [
          team.id,
          team.stadiumId,
        ])
      );
      const rows = await db.select().from(games);

      for (const game of rows) {
        expect(game).toMatchObject({
          status: 'scheduled',
          homeScore: 0,
          awayScore: 0,
          quarter: 0,
          timeRemaining: '15:00',
          stadiumId: stadiumOf.get(game.homeTeamId),
        });
        expect(game.scheduledDate.slice(0, 10)).toBe(dayOfWeek(game.week));
      }
    });

    it('gives every game its own UUID', async () => {
      const ids = (await db.select({ id: games.id }).from(games)).map((game) => game.id);

      expect(new Set(ids).size).toBe(256);
      expect(ids.every((id) => UUID_V4.test(id))).toBe(true);
    });
  });
});
