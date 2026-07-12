import Database from 'better-sqlite3';
import { drizzle } from 'drizzle-orm/better-sqlite3';
import { afterEach, beforeAll, describe, expect, it } from 'vitest';

import { DrizzleTeamStatsRepository } from './drizzleTeamStatsRepository';

import type { NewTeamStats } from '@/db/schema/seasons';
import { teamStats, seasons } from '@/db/schema/seasons';
import { stadiums } from '@/db/schema/stadiums';
import { teams } from '@/db/schema/teams';

/**
 * Helper function to create in-memory test database
 */
function createTestDatabase() {
  const sqlite = new Database(':memory:');
  // Enable foreign keys
  sqlite.pragma('foreign_keys = ON');
  return { db: drizzle(sqlite), sqlite };
}

/**
 * Helper function to create schema for tests
 */
function createSchema(sqlite: Database.Database): void {
  // Create stadiums table (needed by teams)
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

  // Create teams table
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

  // Create seasons table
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

  // Create team_stats table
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
async function seedTestData(db: ReturnType<typeof drizzle>): Promise<{
  teamIds: string[];
  seasonId: string;
}> {
  const stadiumId = 'stadium-1';
  const seasonId = 'season-2024';
  const teamIds = ['team-1', 'team-2', 'team-3', 'team-4'];

  // Insert stadium
  await db
    .insert(stadiums)
    .values({
      id: stadiumId,
      name: 'Test Stadium',
      city: 'Test City',
      state: 'TS',
      capacity: 50000,
      surfaceType: 'grass',
      roofType: 'open',
    })
    .run();

  // Insert teams (AFC East and AFC North)
  await db
    .insert(teams)
    .values([
      {
        id: 'team-1',
        name: 'Patriots',
        city: 'New England',
        abbreviation: 'NE',
        conference: 'AFC',
        division: 'East',
        primaryColor: '#002244',
        secondaryColor: '#B0B7BC',
        stadiumId,
      },
      {
        id: 'team-2',
        name: 'Dolphins',
        city: 'Miami',
        abbreviation: 'MIA',
        conference: 'AFC',
        division: 'East',
        primaryColor: '#008E97',
        secondaryColor: '#F58226',
        stadiumId,
      },
      {
        id: 'team-3',
        name: 'Steelers',
        city: 'Pittsburgh',
        abbreviation: 'PIT',
        conference: 'AFC',
        division: 'North',
        primaryColor: '#FFB612',
        secondaryColor: '#000000',
        stadiumId,
      },
      {
        id: 'team-4',
        name: 'Ravens',
        city: 'Baltimore',
        abbreviation: 'BAL',
        conference: 'AFC',
        division: 'North',
        primaryColor: '#241773',
        secondaryColor: '#000000',
        stadiumId,
      },
    ])
    .run();

  // Insert season
  await db
    .insert(seasons)
    .values({
      id: seasonId,
      year: 2024,
      name: '2024 NFL Season',
      status: 'regular',
    })
    .run();

  return { teamIds, seasonId };
}

describe('DrizzleTeamStatsRepository', () => {
  let repository: DrizzleTeamStatsRepository;
  let db: ReturnType<typeof drizzle>;
  let sqlite: Database.Database;

  beforeAll(() => {
    const setup = createTestDatabase();
    db = setup.db;
    sqlite = setup.sqlite;
    createSchema(sqlite);
    repository = new DrizzleTeamStatsRepository(db);
  });

  afterEach(() => {
    // Clean up tables between tests (in correct order due to foreign keys)
    sqlite.exec('DELETE FROM team_stats;');
    sqlite.exec('DELETE FROM teams;');
    sqlite.exec('DELETE FROM seasons;');
    sqlite.exec('DELETE FROM stadiums;');
  });

  describe('findByTeamAndSeason', () => {
    it('should return team stats when found', async () => {
      const { teamIds, seasonId } = await seedTestData(db);

      const teamId = teamIds[0]!;
      const statsData: NewTeamStats = {
        teamId,
        seasonId,
        wins: 10,
        losses: 6,
        ties: 0,
        pointsFor: 350,
        pointsAgainst: 300,
      };

      await db.insert(teamStats).values(statsData).run();

      const result = await repository.findByTeamAndSeason(teamId, seasonId);

      expect(result).not.toBeNull();
      expect(result?.teamId).toBe(teamId);
      expect(result?.seasonId).toBe(seasonId);
      expect(result?.wins).toBe(10);
      expect(result?.losses).toBe(6);
    });

    it('should return null when stats not found', async () => {
      const result = await repository.findByTeamAndSeason('nonexistent', 'season-2024');
      expect(result).toBeNull();
    });
  });

  describe('findBySeason', () => {
    it('should return all team stats for a season', async () => {
      const { teamIds, seasonId } = await seedTestData(db);
      const teamId = teamIds[0]!;

      await db
        .insert(teamStats)
        .values([
          {
            teamId,
            seasonId,
            wins: 10,
            losses: 6,
            ties: 0,
            pointsFor: 350,
            pointsAgainst: 300,
          },
          {
            teamId: teamIds[1]!,
            seasonId,
            wins: 9,
            losses: 7,
            ties: 0,
            pointsFor: 340,
            pointsAgainst: 310,
          },
          {
            teamId: teamIds[2]!,
            seasonId,
            wins: 11,
            losses: 5,
            ties: 0,
            pointsFor: 380,
            pointsAgainst: 290,
          },
          {
            teamId: teamIds[3]!,
            seasonId,
            wins: 8,
            losses: 8,
            ties: 0,
            pointsFor: 320,
            pointsAgainst: 330,
          },
        ])
        .run();

      const result = await repository.findBySeason(seasonId);

      expect(result).toHaveLength(4);
      expect(result.every((s) => s.seasonId === seasonId)).toBe(true);
    });

    it('should return empty array when no stats for season', async () => {
      const result = await repository.findBySeason('season-2025');
      expect(result).toHaveLength(0);
    });
  });

  describe('findByTeam', () => {
    it('should return all stats for a team ordered by season (most recent first)', async () => {
      const { teamIds, seasonId } = await seedTestData(db);

      // Insert additional season
      await db
        .insert(seasons)
        .values({
          id: 'season-2023',
          year: 2023,
          name: '2023 NFL Season',
          status: 'completed',
        })
        .run();

      await db
        .insert(teamStats)
        .values([
          {
            teamId: teamIds[0]!,
            seasonId,
            wins: 10,
            losses: 6,
            ties: 0,
            pointsFor: 350,
            pointsAgainst: 300,
          },
          {
            teamId: teamIds[0]!,
            seasonId: 'season-2023',
            wins: 8,
            losses: 8,
            ties: 0,
            pointsFor: 320,
            pointsAgainst: 320,
          },
        ])
        .run();

      const teamId = teamIds[0]!;
      const result = await repository.findByTeam(teamId);

      expect(result).toHaveLength(2);
      expect(result[0]!.seasonId).toBe(seasonId); // Most recent first
      expect(result[1]!.seasonId).toBe('season-2023');
    });

    it('should return empty array when team has no stats', async () => {
      const { teamIds } = await seedTestData(db);
      const teamId = teamIds[0]!;
      const result = await repository.findByTeam(teamId);
      expect(result).toHaveLength(0);
    });
  });

  describe('upsert', () => {
    it('should insert new stats', async () => {
      const { teamIds, seasonId } = await seedTestData(db);

      const statsData: NewTeamStats[] = [
        {
          teamId: teamIds[0]!,
          seasonId,
          wins: 10,
          losses: 6,
          ties: 0,
          pointsFor: 350,
          pointsAgainst: 300,
        },
      ];

      await repository.upsert(statsData);

      const teamId = teamIds[0]!;
      const result = await repository.findByTeamAndSeason(teamId, seasonId);
      expect(result).not.toBeNull();
      expect(result?.wins).toBe(10);
    });

    it('should update existing stats', async () => {
      const { teamIds, seasonId } = await seedTestData(db);

      // Insert initial stats
      const initialStats: NewTeamStats = {
        teamId: teamIds[0]!,
        seasonId,
        wins: 5,
        losses: 3,
        ties: 0,
        pointsFor: 175,
        pointsAgainst: 150,
      };

      await db.insert(teamStats).values(initialStats).run();

      // Upsert with updated values
      const updatedStats: NewTeamStats[] = [
        {
          teamId: teamIds[0]!,
          seasonId,
          wins: 10,
          losses: 6,
          ties: 0,
          pointsFor: 350,
          pointsAgainst: 300,
        },
      ];

      await repository.upsert(updatedStats);

      const teamId = teamIds[0]!;
      const result = await repository.findByTeamAndSeason(teamId, seasonId);
      expect(result?.wins).toBe(10);
      expect(result?.losses).toBe(6);
    });

    it('should handle empty array', async () => {
      // Should not throw
      await repository.upsert([]);
    });
  });

  describe('getLeagueRankings', () => {
    it('should return teams ordered by wins, then losses, then points for', async () => {
      const { teamIds, seasonId } = await seedTestData(db);

      await db
        .insert(teamStats)
        .values([
          {
            teamId: teamIds[0]!,
            seasonId,
            wins: 10,
            losses: 6,
            ties: 0,
            pointsFor: 350,
            pointsAgainst: 300,
          },
          {
            teamId: teamIds[1]!,
            seasonId,
            wins: 9,
            losses: 7,
            ties: 0,
            pointsFor: 340,
            pointsAgainst: 310,
          },
          {
            teamId: teamIds[2]!,
            seasonId,
            wins: 11,
            losses: 5,
            ties: 0,
            pointsFor: 380,
            pointsAgainst: 290,
          },
          {
            teamId: teamIds[3]!,
            seasonId,
            wins: 10,
            losses: 6,
            ties: 0,
            pointsFor: 370,
            pointsAgainst: 290,
          },
        ])
        .run();

      const result = await repository.getLeagueRankings(seasonId);

      expect(result).toHaveLength(4);
      // Order: Steelers (11-5), then teams with 10-6 ordered by points for
      expect(result[0]!.teamId).toBe(teamIds[2]); // 11-5
      expect(result[1]!.teamId).toBe(teamIds[3]); // 10-6, 370 points
      expect(result[2]?.teamId).toBe(teamIds[0]); // 10-6, 350 points
      expect(result[3]!.teamId).toBe(teamIds[1]); // 9-7
    });

    it('should return empty array when no stats for season', async () => {
      const result = await repository.getLeagueRankings('season-2025');
      expect(result).toHaveLength(0);
    });
  });

  describe('getDivisionStandings', () => {
    it('should return AFC East standings', async () => {
      const { teamIds, seasonId } = await seedTestData(db);

      await db
        .insert(teamStats)
        .values([
          {
            teamId: teamIds[0]!,
            seasonId,
            wins: 10,
            losses: 6,
            ties: 0,
            pointsFor: 350,
            pointsAgainst: 300,
          },
          {
            teamId: teamIds[1]!,
            seasonId,
            wins: 9,
            losses: 7,
            ties: 0,
            pointsFor: 340,
            pointsAgainst: 310,
          },
          {
            teamId: teamIds[2]!,
            seasonId,
            wins: 11,
            losses: 5,
            ties: 0,
            pointsFor: 380,
            pointsAgainst: 290,
          },
          {
            teamId: teamIds[3]!,
            seasonId,
            wins: 8,
            losses: 8,
            ties: 0,
            pointsFor: 320,
            pointsAgainst: 330,
          },
        ])
        .run();
      const result = await repository.getDivisionStandings(seasonId, 'AFC', 'East');

      expect(result).toHaveLength(2);
      expect(result[0]!.teamId).toBe('team-1'); // 10-6
      expect(result[1]!.teamId).toBe('team-2'); // 9-7
    });

    it('should return AFC North standings', async () => {
      const { teamIds, seasonId } = await seedTestData(db);

      await db
        .insert(teamStats)
        .values([
          {
            teamId: teamIds[0]!,
            seasonId,
            wins: 10,
            losses: 6,
            ties: 0,
            pointsFor: 350,
            pointsAgainst: 300,
          },
          {
            teamId: teamIds[1]!,
            seasonId,
            wins: 9,
            losses: 7,
            ties: 0,
            pointsFor: 340,
            pointsAgainst: 310,
          },
          {
            teamId: teamIds[2]!,
            seasonId,
            wins: 11,
            losses: 5,
            ties: 0,
            pointsFor: 380,
            pointsAgainst: 290,
          },
          {
            teamId: teamIds[3]!,
            seasonId,
            wins: 8,
            losses: 8,
            ties: 0,
            pointsFor: 320,
            pointsAgainst: 330,
          },
        ])
        .run();
      const result = await repository.getDivisionStandings(seasonId, 'AFC', 'North');

      expect(result).toHaveLength(2);
      expect(result[0]!.teamId).toBe('team-3'); // 11-5
      expect(result[1]!.teamId).toBe('team-4'); // 8-8
    });

    it('should return empty array for division with no teams', async () => {
      const { teamIds, seasonId } = await seedTestData(db);

      await db
        .insert(teamStats)
        .values([
          {
            teamId: teamIds[0]!,
            seasonId,
            wins: 10,
            losses: 6,
            ties: 0,
            pointsFor: 350,
            pointsAgainst: 300,
          },
          {
            teamId: teamIds[1]!,
            seasonId,
            wins: 9,
            losses: 7,
            ties: 0,
            pointsFor: 340,
            pointsAgainst: 310,
          },
          {
            teamId: teamIds[2]!,
            seasonId,
            wins: 11,
            losses: 5,
            ties: 0,
            pointsFor: 380,
            pointsAgainst: 290,
          },
          {
            teamId: teamIds[3]!,
            seasonId,
            wins: 8,
            losses: 8,
            ties: 0,
            pointsFor: 320,
            pointsAgainst: 330,
          },
        ])
        .run();
      const result = await repository.getDivisionStandings(seasonId, 'NFC', 'East');

      expect(result).toHaveLength(0);
    });
  });

  describe('deleteBySeason', () => {
    it('should delete all stats for a season', async () => {
      const { teamIds, seasonId } = await seedTestData(db);

      await db
        .insert(teamStats)
        .values([
          {
            teamId: teamIds[0]!,
            seasonId,
            wins: 10,
            losses: 6,
            ties: 0,
            pointsFor: 350,
            pointsAgainst: 300,
          },
          {
            teamId: teamIds[1]!,
            seasonId,
            wins: 9,
            losses: 7,
            ties: 0,
            pointsFor: 340,
            pointsAgainst: 310,
          },
        ])
        .run();

      await repository.deleteBySeason(seasonId);

      const result = await repository.findBySeason(seasonId);
      expect(result).toHaveLength(0);
    });
  });
});
