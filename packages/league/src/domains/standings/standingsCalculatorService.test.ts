import { games } from '@endzone/database/schema/games';
import { seasons, teamStats } from '@endzone/database/schema/seasons';
import { stadiums } from '@endzone/database/schema/stadiums';
import { teams } from '@endzone/database/schema/teams';
import { createTestDatabase } from '@endzone/database/testing/testDatabase';
import type { Database } from '@endzone/database/types';
import { beforeAll, beforeEach, describe, expect, it } from 'vitest';

import { StandingsCalculatorService } from './standingsCalculatorService';
import { DrizzleGameRepository } from '../../repositories/game/drizzleGameRepository';
import { DrizzleSeasonRepository } from '../../repositories/season/drizzleSeasonRepository';
import { DrizzleTeamRepository } from '../../repositories/team/drizzleTeamRepository';

/**
 * Helper function to seed test data
 */
async function seedTestData(db: Database): Promise<{ seasonId: string }> {
  const seasonId = 'season-2024';

  // Insert stadiums
  for (let i = 1; i <= 32; i++) {
    await db.insert(stadiums).values({
      id: `stadium-${i}`,
      name: `Stadium ${i}`,
      city: `City ${i}`,
      state: 'ST',
      capacity: 50000,
      surfaceType: 'grass',
      roofType: 'open',
    });
  }

  // Insert teams (AFC North as example)
  const afcNorthTeams = [
    { id: 'team-1', name: 'Team 1', city: 'City 1', abbr: 'T01' },
    { id: 'team-2', name: 'Team 2', city: 'City 2', abbr: 'T02' },
    { id: 'team-3', name: 'Team 3', city: 'City 3', abbr: 'T03' },
    { id: 'team-4', name: 'Team 4', city: 'City 4', abbr: 'T04' },
  ];

  for (const team of afcNorthTeams) {
    await db.insert(teams).values({
      id: team.id,
      name: team.name,
      city: team.city,
      abbreviation: team.abbr,
      conference: 'AFC',
      division: 'North',
      primaryColor: '#FF0000',
      secondaryColor: '#0000FF',
      stadiumId: `stadium-${parseInt(team.id.split('-')[1]!)}`,
    });
  }

  // Insert season
  await db.insert(seasons).values({
    id: seasonId,
    year: 2024,
    name: '2024 Season',
    status: 'regular',
    currentWeek: 10,
    totalWeeks: 18,
  });

  return { seasonId };
}

describe('StandingsCalculatorService', () => {
  let db: Database;
  let service: StandingsCalculatorService;
  let seasonId: string;

  beforeAll(async () => {
    db = await createTestDatabase({ seed: false });

    const testData = await seedTestData(db);
    seasonId = testData.seasonId;

    const gameRepo = new DrizzleGameRepository(db);
    const teamRepo = new DrizzleTeamRepository(db);
    const seasonRepo = new DrizzleSeasonRepository(db);

    service = new StandingsCalculatorService(teamRepo, seasonRepo, gameRepo);
  });

  describe('calculateDivisionStandings', () => {
    beforeEach(async () => {
      await db.delete(teamStats);
      await db.delete(games);
    });

    it('should rank division teams by win percentage', async () => {
      // Create stats with different records
      await db.insert(teamStats).values([
        {
          teamId: 'team-1',
          seasonId,
          wins: 4,
          losses: 0,
          ties: 0,
          pointsFor: 100,
          pointsAgainst: 50,
        },
        {
          teamId: 'team-2',
          seasonId,
          wins: 3,
          losses: 1,
          ties: 0,
          pointsFor: 90,
          pointsAgainst: 60,
        },
        {
          teamId: 'team-3',
          seasonId,
          wins: 1,
          losses: 3,
          ties: 0,
          pointsFor: 60,
          pointsAgainst: 90,
        },
        {
          teamId: 'team-4',
          seasonId,
          wins: 0,
          losses: 4,
          ties: 0,
          pointsFor: 50,
          pointsAgainst: 100,
        },
      ]);

      const standings = await service.calculateDivisionStandings(seasonId, 'AFC', 'North');

      expect(standings).toHaveLength(4);
      expect(standings[0]!.team.id).toBe('team-1');
      expect(standings[0]!.divisionRank).toBe(1);
      expect(standings[0]!.wins).toBe(4);

      expect(standings[1]!.team.id).toBe('team-2');
      expect(standings[1]!.divisionRank).toBe(2);
      expect(standings[1]!.wins).toBe(3);

      expect(standings[2]!.team.id).toBe('team-3');
      expect(standings[2]!.divisionRank).toBe(3);

      expect(standings[3]!.team.id).toBe('team-4');
      expect(standings[3]!.divisionRank).toBe(4);
    });

    it('counts a tie as half a win when ranking a division', async () => {
      const record = (teamId: string, wins: number, losses: number, ties: number) => ({
        teamId,
        seasonId,
        wins,
        losses,
        ties,
        pointsFor: 300,
        pointsAgainst: 300,
      });
      await db
        .insert(teamStats)
        .values([
          record('team-1', 7, 9, 0),
          record('team-2', 7, 8, 1),
          record('team-3', 9, 6, 1),
          record('team-4', 9, 5, 2),
        ]);

      const standings = await service.calculateDivisionStandings(seasonId, 'AFC', 'North');

      expect(standings.map((s) => [s.team.id, s.divisionRank])).toEqual([
        ['team-4', 1],
        ['team-3', 2],
        ['team-2', 3],
        ['team-1', 4],
      ]);
    });

    it('should apply head-to-head tiebreaker', async () => {
      // Two teams with same record
      await db.insert(teamStats).values([
        {
          teamId: 'team-1',
          seasonId,
          wins: 3,
          losses: 1,
          ties: 0,
          pointsFor: 80,
          pointsAgainst: 60,
        },
        {
          teamId: 'team-2',
          seasonId,
          wins: 3,
          losses: 1,
          ties: 0,
          pointsFor: 80,
          pointsAgainst: 60,
        },
        {
          teamId: 'team-3',
          seasonId,
          wins: 1,
          losses: 3,
          ties: 0,
          pointsFor: 60,
          pointsAgainst: 80,
        },
        {
          teamId: 'team-4',
          seasonId,
          wins: 1,
          losses: 3,
          ties: 0,
          pointsFor: 60,
          pointsAgainst: 80,
        },
      ]);

      // Create a game where team-1 beat team-2
      await db.insert(games).values({
        id: 'game-1',
        homeTeamId: 'team-1',
        awayTeamId: 'team-2',
        stadiumId: 'stadium-1',
        seasonId,
        scheduledDate: '2024-10-01',
        week: 1,
        status: 'completed',
        homeScore: 28,
        awayScore: 21,
      });

      const standings = await service.calculateDivisionStandings(seasonId, 'AFC', 'North');

      // team-1 should be ranked higher due to head-to-head win
      expect(standings[0]!.team.id).toBe('team-1');
      expect(standings[1]!.team.id).toBe('team-2');
    });

    it('keeps the head-to-head winner ahead even with fewer points scored', async () => {
      const record = { seasonId, wins: 3, losses: 1, ties: 0, pointsAgainst: 60 };
      await db.insert(teamStats).values([
        { ...record, teamId: 'team-1', pointsFor: 95 },
        { ...record, teamId: 'team-2', pointsFor: 70 },
        { ...record, teamId: 'team-3', wins: 1, losses: 3, pointsFor: 60 },
        { ...record, teamId: 'team-4', wins: 0, losses: 4, pointsFor: 50 },
      ]);
      await db.insert(games).values({
        id: 'game-h2h',
        homeTeamId: 'team-1',
        awayTeamId: 'team-2',
        stadiumId: 'stadium-1',
        seasonId,
        scheduledDate: '2024-10-01',
        week: 1,
        status: 'completed',
        homeScore: 17,
        awayScore: 24,
      });

      const standings = await service.calculateDivisionStandings(seasonId, 'AFC', 'North');

      expect(standings.map((s) => s.team.id)).toEqual(['team-2', 'team-1', 'team-3', 'team-4']);
      expect(standings.map((s) => s.divisionRank)).toEqual([1, 2, 3, 4]);
    });
  });

  describe('calculateConferenceStandings', () => {
    beforeEach(async () => {
      await db.delete(teamStats);
    });

    it('should rank all teams in conference by win percentage', async () => {
      await db.insert(teamStats).values([
        {
          teamId: 'team-1',
          seasonId,
          wins: 4,
          losses: 0,
          ties: 0,
          pointsFor: 100,
          pointsAgainst: 50,
        },
        {
          teamId: 'team-2',
          seasonId,
          wins: 3,
          losses: 1,
          ties: 0,
          pointsFor: 90,
          pointsAgainst: 60,
        },
        {
          teamId: 'team-3',
          seasonId,
          wins: 1,
          losses: 3,
          ties: 0,
          pointsFor: 60,
          pointsAgainst: 90,
        },
        {
          teamId: 'team-4',
          seasonId,
          wins: 0,
          losses: 4,
          ties: 0,
          pointsFor: 50,
          pointsAgainst: 100,
        },
      ]);

      const standings = await service.calculateConferenceStandings(seasonId, 'AFC');

      expect(standings).toHaveLength(4);
      expect(standings[0]!.team.id).toBe('team-1');
      expect(standings[0]!.conferenceRank).toBe(1);
      expect(standings[3]!.team.id).toBe('team-4');
      expect(standings[3]!.conferenceRank).toBe(4);
    });
  });

  describe('calculatePlayoffSeeds', () => {
    beforeEach(async () => {
      await db.delete(teamStats);
    });

    it('should assign division winners top playoff seeds', async () => {
      await db.insert(teamStats).values([
        {
          teamId: 'team-1',
          seasonId,
          wins: 4,
          losses: 0,
          ties: 0,
          pointsFor: 100,
          pointsAgainst: 50,
        },
        {
          teamId: 'team-2',
          seasonId,
          wins: 3,
          losses: 1,
          ties: 0,
          pointsFor: 90,
          pointsAgainst: 60,
        },
        {
          teamId: 'team-3',
          seasonId,
          wins: 1,
          losses: 3,
          ties: 0,
          pointsFor: 60,
          pointsAgainst: 90,
        },
        {
          teamId: 'team-4',
          seasonId,
          wins: 0,
          losses: 4,
          ties: 0,
          pointsFor: 50,
          pointsAgainst: 100,
        },
      ]);

      const seeds = await service.calculatePlayoffSeeds(seasonId, 'AFC');

      // All 4 teams in the conference are returned
      expect(seeds).toHaveLength(4);

      // Team 1 is division winner with best record, gets seed 1
      expect(seeds[0]!.team.id).toBe('team-1');
      expect(seeds[0]!.seed).toBe(1);
      expect(seeds[0]!.isDivisionWinner).toBe(true);
    });
  });
});
