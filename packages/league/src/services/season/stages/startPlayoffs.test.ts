import { games } from '@endzone/database/schema/games';
import { teamStats } from '@endzone/database/schema/seasons';
import { teams } from '@endzone/database/schema/teams';
import { QueryCounter } from '@endzone/database/testing/queryCounter';
import { createTestDatabase } from '@endzone/database/testing/testDatabase';
import type { Database } from '@endzone/database/types';
import { and, eq, isNotNull } from 'drizzle-orm';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { startPlayoffs } from './startPlayoffs';
import { StandingsCalculatorService } from '../../../domains/standings/standingsCalculatorService';
import {
  careerSeasonForTest,
  recordsForTest,
  seasonRow,
} from '../../../testing/careerSeasonForTest';

let db: Database;
let seasonId: string;

beforeEach(async () => {
  db = await createTestDatabase();
  seasonId = (await careerSeasonForTest(db)).seasonId;
  await recordsForTest(db, seasonId);
});

async function standings() {
  return db
    .select({
      teamId: teamStats.teamId,
      wins: teamStats.wins,
      divisionRank: teamStats.divisionRank,
      seed: teamStats.playoffSeed,
      conference: teams.conference,
      division: teams.division,
      stadiumId: teams.stadiumId,
    })
    .from(teamStats)
    .innerJoin(teams, eq(teams.id, teamStats.teamId))
    .where(eq(teamStats.seasonId, seasonId));
}

function wildCardGames() {
  return db
    .select()
    .from(games)
    .where(and(eq(games.seasonId, seasonId), isNotNull(games.playoffRound)));
}

describe('starting the playoffs', () => {
  it('ranks every division and seeds 7 teams per conference, division winners first', async () => {
    await startPlayoffs(db, seasonId);

    const rows = await standings();
    for (const conference of ['AFC', 'NFC'] as const) {
      const own = rows.filter((row) => row.conference === conference);
      for (const division of ['North', 'South', 'East', 'West'] as const) {
        const ranks = own.filter((row) => row.division === division).map((row) => row.divisionRank);
        expect(ranks.sort()).toEqual([1, 2, 3, 4]);
      }
      const seeded = own.filter((row) => row.seed !== null).sort((a, b) => a.seed! - b.seed!);
      expect(seeded.map((row) => row.seed)).toEqual([1, 2, 3, 4, 5, 6, 7]);
      expect(seeded.slice(0, 4).every((row) => row.divisionRank === 1)).toBe(true);
      expect(seeded.slice(4).every((row) => row.divisionRank !== 1)).toBe(true);
      const bestLeftOut = Math.max(
        ...own.filter((row) => row.seed === null && row.divisionRank !== 1).map((row) => row.wins)
      );
      expect(seeded[6]!.wins).toBeGreaterThanOrEqual(bestLeftOut);
    }
  });

  it('schedules the Wild Card round the week after the regular season, at the higher seed', async () => {
    await startPlayoffs(db, seasonId);

    const rows = await standings();
    const byTeam = new Map(rows.map((row) => [row.teamId, row]));
    const scheduled = await wildCardGames();
    expect(scheduled).toHaveLength(6);
    for (const game of scheduled) {
      const home = byTeam.get(game.homeTeamId)!;
      const away = byTeam.get(game.awayTeamId)!;
      expect(game).toMatchObject({ week: 18, playoffRound: 'wild_card', status: 'scheduled' });
      expect(home.conference).toBe(away.conference);
      expect(home.seed! + away.seed!).toBe(9);
      expect(home.seed!).toBeLessThan(away.seed!);
      expect(game.stadiumId).toBe(home.stadiumId);
      expect(game.scheduledDate > '2026-12-21').toBe(true);
    }
    expect(await seasonRow(db, seasonId)).toMatchObject({ status: 'playoffs', currentWeek: 18 });
  });

  it('schedules the round once when it is asked twice', async () => {
    await startPlayoffs(db, seasonId);
    await startPlayoffs(db, seasonId);

    expect(await wildCardGames()).toHaveLength(6);
  });

  it('locks the season before looking for the round, so two requests cannot both add it', async () => {
    const queries = new QueryCounter();
    db = await createTestDatabase({ logger: queries });
    seasonId = (await careerSeasonForTest(db)).seasonId;
    queries.reset();

    await startPlayoffs(db, seasonId);

    expect(queries.statements[0]).toMatch(/from "seasons".*for update/is);
  });

  // Seeding computed every division table a second time while the season row stayed locked.
  it('ranks each of the 8 divisions once', async () => {
    const divisions = vi.spyOn(StandingsCalculatorService.prototype, 'calculateDivisionStandings');

    await startPlayoffs(db, seasonId);

    expect(divisions).toHaveBeenCalledTimes(8);
    divisions.mockRestore();
  });
});
