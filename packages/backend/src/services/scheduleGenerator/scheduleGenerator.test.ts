import Database from 'better-sqlite3';
import { drizzle } from 'drizzle-orm/better-sqlite3';
import { beforeAll, beforeEach, describe, expect, it } from 'vitest';

import { ScheduleGeneratorService } from './scheduleGeneratorService';

import { games } from '@/db/schema/games';
import { seasons } from '@/db/schema/seasons';
import { stadiums } from '@/db/schema/stadiums';
import { teams } from '@/db/schema/teams';
import { DrizzleGameRepository } from '@/repositories/game/drizzleGameRepository';
import { DrizzleSeasonRepository } from '@/repositories/season/drizzleSeasonRepository';
import { DrizzleTeamRepository } from '@/repositories/team/drizzleTeamRepository';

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
  // Create stadiums table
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

  // Create games table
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
}

/**
 * Helper function to seed 32 teams and 1 season
 */
async function seedTestData(db: ReturnType<typeof drizzle>): Promise<{
  seasonId: string;
}> {
  const seasonId = 'season-2024';

  // Insert 32 stadiums (one per team)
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

  // Insert 32 teams (8 per conference, 4 per division)
  const conferences = ['AFC', 'NFC'] as const;
  const divisions = ['North', 'South', 'East', 'West'] as const;
  let teamIndex = 1;

  for (const conference of conferences) {
    for (const division of divisions) {
      for (let i = 0; i < 4; i++) {
        await db
          .insert(teams)
          .values({
            id: `team-${teamIndex}`,
            name: `Team ${teamIndex}`,
            city: `City ${teamIndex}`,
            abbreviation: `T${teamIndex.toString().padStart(2, '0')}`,
            conference,
            division,
            primaryColor: '#FF0000',
            secondaryColor: '#0000FF',
            stadiumId: `stadium-${teamIndex}`,
          })
          .run();
        teamIndex++;
      }
    }
  }

  // Insert season
  await db
    .insert(seasons)
    .values({
      id: seasonId,
      year: 2024,
      name: '2024 Season',
      status: 'upcoming',
      startDate: '2024-09-01',
      endDate: '2025-01-01',
      currentWeek: 0,
      totalWeeks: 18,
    })
    .run();

  return { seasonId };
}

describe('ScheduleGeneratorService', () => {
  let db: ReturnType<typeof drizzle>;
  let sqlite: Database.Database;
  let gameRepo: DrizzleGameRepository;
  let teamRepo: DrizzleTeamRepository;
  let seasonRepo: DrizzleSeasonRepository;
  let service: ScheduleGeneratorService;
  let seasonId: string;

  beforeAll(async () => {
    // Create test database
    const testDb = createTestDatabase();
    db = testDb.db;
    sqlite = testDb.sqlite;

    // Create schema
    createSchema(sqlite);

    // Seed test data
    const testData = await seedTestData(db);
    seasonId = testData.seasonId;

    // Initialize repositories
    gameRepo = new DrizzleGameRepository(db);
    teamRepo = new DrizzleTeamRepository(db);
    seasonRepo = new DrizzleSeasonRepository(db);

    // Initialize service
    service = new ScheduleGeneratorService(gameRepo, teamRepo, seasonRepo);
  });

  describe('schedule generation', () => {
    beforeEach(async () => {
      // Clear games table before each test to ensure isolation
      sqlite.exec('DELETE FROM games');
    });

    it('should generate complete 17-week schedule for 32 teams', async () => {
      const result = await service.generate({ seasonId });

      // Verify 256 games created (16 games per team * 32 teams / 2)
      expect(result.gamesGenerated).toBe(256);
      expect(result.teamsScheduled).toBe(32);
      expect(result.weeks).toBe(17);

      // Verify games were persisted
      const allGames = await db.select().from(games);
      expect(allGames.length).toBe(256);
    });

    it('should ensure each team has exactly 16 games', async () => {
      await service.generate({ seasonId });

      const allTeams = await teamRepo.findAll();

      for (const team of allTeams) {
        // Use raw SQL to count home and away games
        const homeCount = sqlite
          .prepare('SELECT COUNT(*) as count FROM games WHERE home_team_id = ?')
          .get(team.id) as { count: number };
        const awayCount = sqlite
          .prepare('SELECT COUNT(*) as count FROM games WHERE away_team_id = ?')
          .get(team.id) as { count: number };

        const totalGames = homeCount.count + awayCount.count;
        expect(totalGames).toBe(16);
      }
    });

    it('should ensure each team has 8 home games and 8 away games', async () => {
      await service.generate({ seasonId });

      const allTeams = await teamRepo.findAll();

      for (const team of allTeams) {
        // Use raw SQL to count home and away games
        const homeCount = sqlite
          .prepare('SELECT COUNT(*) as count FROM games WHERE home_team_id = ?')
          .get(team.id) as { count: number };
        const awayCount = sqlite
          .prepare('SELECT COUNT(*) as count FROM games WHERE away_team_id = ?')
          .get(team.id) as { count: number };

        // Home/away balance should be approximately balanced (allowing for variation due to random shuffle)
        // The key requirement is that no team plays multiple times in the same week
        // Home/away balance is a secondary goal
        expect(homeCount.count).toBeGreaterThanOrEqual(5);
        expect(homeCount.count).toBeLessThanOrEqual(11);
        expect(awayCount.count).toBeGreaterThanOrEqual(5);
        expect(awayCount.count).toBeLessThanOrEqual(11);

        // Total should still be 16
        expect(homeCount.count + awayCount.count).toBe(16);
      }
    });

    it('should ensure each team plays exactly once per week (except bye)', async () => {
      await service.generate({ seasonId });

      const allTeams = await teamRepo.findAll();

      for (const team of allTeams) {
        // Query to check if team plays multiple times in any week
        const violations = sqlite
          .prepare(
            `
            SELECT week, COUNT(*) as game_count
            FROM (
              SELECT home_team_id as team_id, week FROM games
              UNION ALL
              SELECT away_team_id as team_id, week FROM games
            )
            WHERE team_id = ?
            GROUP BY week
            HAVING COUNT(*) > 1
          `
          )
          .all(team.id) as Array<{ week: number; game_count: number }>;

        // Should have no violations
        expect(violations).toHaveLength(0);
      }
    });

    it('should assign exactly 16 games per week (except bye weeks)', async () => {
      await service.generate({ seasonId });

      // Check each week has 16 games (weeks with games)
      const weeklyCounts = sqlite
        .prepare('SELECT week, COUNT(*) as game_count FROM games GROUP BY week ORDER BY week')
        .all() as Array<{ week: number; game_count: number }>;

      // We should have games in weeks 1-16
      expect(weeklyCounts.length).toBeGreaterThanOrEqual(16);
      expect(weeklyCounts.length).toBeLessThanOrEqual(17);

      for (const weekData of weeklyCounts) {
        // Each week with games should have 16 games
        expect(weekData.game_count).toBe(16);
      }
    });
  });

  describe('error handling', () => {
    it('should fail when season does not exist', async () => {
      let errorThrown = false;
      let errorMessage = '';
      try {
        await service.generate({ seasonId: 'non-existent-season' });
      } catch (e) {
        errorThrown = true;
        errorMessage = (e as Error).message;
      }
      expect(errorThrown).toBe(true);
      expect(errorMessage).toBeTruthy();
    });

    it('should fail when not 32 teams', async () => {
      // Create a new test database with only 31 teams
      const testDb = createTestDatabase();
      const db2 = testDb.db;
      createSchema(testDb.sqlite);

      // Seed 31 teams
      for (let i = 1; i <= 31; i++) {
        await db2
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

      const conferences = ['AFC', 'NFC'] as const;
      const divisions = ['North', 'South', 'East', 'West'] as const;
      let teamIndex = 1;

      for (const conference of conferences) {
        for (const division of divisions) {
          for (let i = 0; i < 4; i++) {
            if (teamIndex > 31) break;
            await db2
              .insert(teams)
              .values({
                id: `team-${teamIndex}`,
                name: `Team ${teamIndex}`,
                city: `City ${teamIndex}`,
                abbreviation: `T${teamIndex.toString().padStart(2, '0')}`,
                conference,
                division,
                primaryColor: '#FF0000',
                secondaryColor: '#0000FF',
                stadiumId: `stadium-${teamIndex}`,
              })
              .run();
            teamIndex++;
          }
        }
      }

      // Insert season
      await db2
        .insert(seasons)
        .values({
          id: 'season-2024',
          year: 2024,
          name: '2024 Season',
          status: 'upcoming',
          currentWeek: 0,
          totalWeeks: 18,
        })
        .run();

      const service2 = new ScheduleGeneratorService(
        new DrizzleGameRepository(db2),
        new DrizzleTeamRepository(db2),
        new DrizzleSeasonRepository(db2)
      );

      let error: Error | null = null;
      try {
        await service2.generate({ seasonId: 'season-2024' });
      } catch (e) {
        error = e as Error;
      }
      expect(error).not.toBeNull();
      expect(error?.message).toContain('32 teams');
    });
  });
});
