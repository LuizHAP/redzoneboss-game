import Database from 'better-sqlite3';
import { drizzle } from 'drizzle-orm/better-sqlite3';
import { beforeAll, beforeEach, describe, expect, it } from 'vitest';

import { StandingsCalculatorService } from './standingsCalculatorService';

import { games } from '@/db/schema/games';
import { seasons, teamStats } from '@/db/schema/seasons';
import { stadiums } from '@/db/schema/stadiums';
import { teams } from '@/db/schema/teams';
import { DrizzleGameRepository } from '@/repositories/game/DrizzleGameRepository';
import { DrizzleSeasonRepository } from '@/repositories/season/DrizzleSeasonRepository';
import { DrizzleTeamRepository } from '@/repositories/team/DrizzleTeamRepository';

/**
 * Helper function to create in-memory test database
 */
function createTestDatabase() {
  const sqlite = new Database(':memory:');
  sqlite.pragma('foreign_keys = ON');
  return { db: drizzle(sqlite), sqlite };
}

/**
 * Helper function to create schema for tests
 */
function createSchema(sqlite: Database.Database): void {
  sqlite.exec(`
    CREATE TABLE stadiums (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      city TEXT NOT NULL,
      state TEXT NOT NULL,
      capacity INTEGER NOT NULL,
      surface_type TEXT NOT NULL,
      roof_type TEXT NOT NULL,
      created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
      updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
    );
  `);

  sqlite.exec(`
    CREATE TABLE teams (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      city TEXT NOT NULL,
      abbreviation TEXT NOT NULL UNIQUE,
      conference TEXT NOT NULL,
      division TEXT NOT NULL,
      logo_url TEXT,
      primary_color TEXT NOT NULL,
      secondary_color TEXT NOT NULL,
      stadium_id TEXT NOT NULL,
      created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
      updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (stadium_id) REFERENCES stadiums(id)
    );
  `);

  sqlite.exec(`
    CREATE TABLE seasons (
      id TEXT PRIMARY KEY,
      year INTEGER NOT NULL UNIQUE,
      name TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'upcoming',
      start_date TEXT,
      end_date TEXT,
      current_week INTEGER DEFAULT 0,
      total_weeks INTEGER NOT NULL DEFAULT 18,
      created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
      updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
    );
  `);

  sqlite.exec(`
    CREATE TABLE games (
      id TEXT PRIMARY KEY,
      home_team_id TEXT NOT NULL,
      away_team_id TEXT NOT NULL,
      stadium_id TEXT NOT NULL,
      season_id TEXT NOT NULL,
      scheduled_date TEXT NOT NULL,
      week INTEGER NOT NULL,
      status TEXT NOT NULL DEFAULT 'scheduled',
      home_score INTEGER NOT NULL DEFAULT 0,
      away_score INTEGER NOT NULL DEFAULT 0,
      quarter INTEGER NOT NULL DEFAULT 0,
      time_remaining TEXT DEFAULT '15:00',
      possession TEXT,
      created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
      updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (home_team_id) REFERENCES teams(id),
      FOREIGN KEY (away_team_id) REFERENCES teams(id),
      FOREIGN KEY (stadium_id) REFERENCES stadiums(id),
      FOREIGN KEY (season_id) REFERENCES seasons(id),
      FOREIGN KEY (possession) REFERENCES teams(id)
    );
  `);

  sqlite.exec(`
    CREATE TABLE team_stats (
      team_id TEXT NOT NULL,
      season_id TEXT NOT NULL,
      wins INTEGER NOT NULL DEFAULT 0,
      losses INTEGER NOT NULL DEFAULT 0,
      ties INTEGER NOT NULL DEFAULT 0,
      points_for INTEGER NOT NULL DEFAULT 0,
      points_against INTEGER NOT NULL DEFAULT 0,
      division_rank INTEGER,
      conference_rank INTEGER,
      created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
      updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
      PRIMARY KEY (team_id, season_id),
      FOREIGN KEY (team_id) REFERENCES teams(id),
      FOREIGN KEY (season_id) REFERENCES seasons(id)
    );
  `);
}

/**
 * Helper function to seed test data
 */
async function seedTestData(db: ReturnType<typeof drizzle>): Promise<{ seasonId: string }> {
  const seasonId = 'season-2024';

  // Insert stadiums
  for (let i = 1; i <= 32; i++) {
    await db
      .insert(stadiums)
      .values({
        id: `stadium-${i}`,
        name: `Stadium ${i}`,
        city: `City ${i}`,
        state: 'ST',
        capacity: 50000,
        surfaceType: 'grass',
        roofType: 'open',
      })
      .run();
  }

  // Insert teams (AFC North as example)
  const afcNorthTeams = [
    { id: 'team-1', name: 'Team 1', city: 'City 1', abbr: 'T01' },
    { id: 'team-2', name: 'Team 2', city: 'City 2', abbr: 'T02' },
    { id: 'team-3', name: 'Team 3', city: 'City 3', abbr: 'T03' },
    { id: 'team-4', name: 'Team 4', city: 'City 4', abbr: 'T04' },
  ];

  for (const team of afcNorthTeams) {
    await db
      .insert(teams)
      .values({
        id: team.id,
        name: team.name,
        city: team.city,
        abbreviation: team.abbr,
        conference: 'AFC',
        division: 'North',
        primaryColor: '#FF0000',
        secondaryColor: '#0000FF',
        stadiumId: `stadium-${parseInt(team.id.split('-')[1]!)}`,
      })
      .run();
  }

  // Insert season
  await db
    .insert(seasons)
    .values({
      id: seasonId,
      year: 2024,
      name: '2024 Season',
      status: 'regular',
      currentWeek: 10,
      totalWeeks: 18,
    })
    .run();

  return { seasonId };
}

describe('StandingsCalculatorService', () => {
  let db: ReturnType<typeof drizzle>;
  let sqlite: Database.Database;
  let service: StandingsCalculatorService;
  let seasonId: string;

  beforeAll(async () => {
    const testDb = createTestDatabase();
    db = testDb.db;
    sqlite = testDb.sqlite;

    createSchema(sqlite);

    const testData = await seedTestData(db);
    seasonId = testData.seasonId;

    const gameRepo = new DrizzleGameRepository(db);
    const teamRepo = new DrizzleTeamRepository(db);
    const seasonRepo = new DrizzleSeasonRepository(db);

    service = new StandingsCalculatorService(teamRepo, seasonRepo, gameRepo);
  });

  describe('calculateDivisionStandings', () => {
    beforeEach(async () => {
      sqlite.exec('DELETE FROM team_stats');
      sqlite.exec('DELETE FROM games');
    });

    it('should rank division teams by win percentage', async () => {
      // Create stats with different records
      await db
        .insert(teamStats)
        .values([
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
        ])
        .run();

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

    it('should apply head-to-head tiebreaker', async () => {
      // Two teams with same record
      await db
        .insert(teamStats)
        .values([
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
        ])
        .run();

      // Create a game where team-1 beat team-2
      await db
        .insert(games)
        .values({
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
        })
        .run();

      const standings = await service.calculateDivisionStandings(seasonId, 'AFC', 'North');

      // team-1 should be ranked higher due to head-to-head win
      expect(standings[0]!.team.id).toBe('team-1');
      expect(standings[1]!.team.id).toBe('team-2');
    });
  });

  describe('calculateConferenceStandings', () => {
    beforeEach(async () => {
      sqlite.exec('DELETE FROM team_stats');
    });

    it('should rank all teams in conference by win percentage', async () => {
      await db
        .insert(teamStats)
        .values([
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
        ])
        .run();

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
      sqlite.exec('DELETE FROM team_stats');
    });

    it('should assign division winners top playoff seeds', async () => {
      await db
        .insert(teamStats)
        .values([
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
        ])
        .run();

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
