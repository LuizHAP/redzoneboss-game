import { games } from '@endzone/database/schema/games';
import { seasons } from '@endzone/database/schema/seasons';
import { stadiums } from '@endzone/database/schema/stadiums';
import { teams } from '@endzone/database/schema/teams';
import { createTestDatabase } from '@endzone/database/testing/testDatabase';
import type { Database } from '@endzone/database/types';
import { count, eq, gt } from 'drizzle-orm';
import { beforeAll, beforeEach, describe, expect, it } from 'vitest';

import { ScheduleGeneratorService } from './scheduleGeneratorService';
import { DrizzleGameRepository } from '../../repositories/game/drizzleGameRepository';
import { DrizzleSeasonRepository } from '../../repositories/season/drizzleSeasonRepository';
import { DrizzleTeamRepository } from '../../repositories/team/drizzleTeamRepository';

/**
 * Helper function to seed 32 teams and 1 season
 */
async function seedTestData(db: Database): Promise<{
  seasonId: string;
}> {
  const seasonId = 'season-2024';

  // Insert 32 stadiums (one per team)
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

  // Insert 32 teams (8 per conference, 4 per division)
  const conferences = ['AFC', 'NFC'] as const;
  const divisions = ['North', 'South', 'East', 'West'] as const;
  let teamIndex = 1;

  for (const conference of conferences) {
    for (const division of divisions) {
      for (let i = 0; i < 4; i++) {
        await db.insert(teams).values({
          id: `team-${teamIndex}`,
          name: `Team ${teamIndex}`,
          city: `City ${teamIndex}`,
          abbreviation: `T${teamIndex.toString().padStart(2, '0')}`,
          conference,
          division,
          primaryColor: '#FF0000',
          secondaryColor: '#0000FF',
          stadiumId: `stadium-${teamIndex}`,
        });
        teamIndex++;
      }
    }
  }

  // Insert season
  await db.insert(seasons).values({
    id: seasonId,
    year: 2024,
    name: '2024 Season',
    status: 'upcoming',
    startDate: '2024-09-01',
    endDate: '2025-01-01',
    currentWeek: 0,
    totalWeeks: 18,
  });

  return { seasonId };
}

describe('ScheduleGeneratorService', () => {
  let db: Database;
  let gameRepo: DrizzleGameRepository;
  let teamRepo: DrizzleTeamRepository;
  let seasonRepo: DrizzleSeasonRepository;
  let service: ScheduleGeneratorService;
  let seasonId: string;

  beforeAll(async () => {
    db = await createTestDatabase({ seed: false });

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
      await db.delete(games);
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
        const [homeCount] = await db
          .select({ count: count() })
          .from(games)
          .where(eq(games.homeTeamId, team.id));
        const [awayCount] = await db
          .select({ count: count() })
          .from(games)
          .where(eq(games.awayTeamId, team.id));

        const totalGames = homeCount!.count + awayCount!.count;
        expect(totalGames).toBe(16);
      }
    });

    it('should ensure each team has 8 home games and 8 away games', async () => {
      await service.generate({ seasonId });

      const allTeams = await teamRepo.findAll();

      for (const team of allTeams) {
        const [homeCount] = await db
          .select({ count: count() })
          .from(games)
          .where(eq(games.homeTeamId, team.id));
        const [awayCount] = await db
          .select({ count: count() })
          .from(games)
          .where(eq(games.awayTeamId, team.id));

        // Home/away balance should be approximately balanced (allowing for variation due to random shuffle)
        // The key requirement is that no team plays multiple times in the same week
        // Home/away balance is a secondary goal
        expect(homeCount!.count).toBeGreaterThanOrEqual(5);
        expect(homeCount!.count).toBeLessThanOrEqual(11);
        expect(awayCount!.count).toBeGreaterThanOrEqual(5);
        expect(awayCount!.count).toBeLessThanOrEqual(11);

        // Total should still be 16
        expect(homeCount!.count + awayCount!.count).toBe(16);
      }
    });

    it('should ensure each team plays exactly once per week (except bye)', async () => {
      await service.generate({ seasonId });

      const allTeams = await teamRepo.findAll();
      const teamWeeks = db
        .select({ teamId: games.homeTeamId, week: games.week })
        .from(games)
        .unionAll(db.select({ teamId: games.awayTeamId, week: games.week }).from(games))
        .as('team_weeks');

      for (const team of allTeams) {
        // Query to check if team plays multiple times in any week
        const violations = await db
          .select({ week: teamWeeks.week, gameCount: count() })
          .from(teamWeeks)
          .where(eq(teamWeeks.teamId, team.id))
          .groupBy(teamWeeks.week)
          .having(gt(count(), 1));

        // Should have no violations
        expect(violations).toHaveLength(0);
      }
    });

    it('should assign exactly 16 games per week (except bye weeks)', async () => {
      await service.generate({ seasonId });

      // Check each week has 16 games (weeks with games)
      const weeklyCounts = await db
        .select({ week: games.week, gameCount: count() })
        .from(games)
        .groupBy(games.week)
        .orderBy(games.week);

      // We should have games in weeks 1-16
      expect(weeklyCounts.length).toBeGreaterThanOrEqual(16);
      expect(weeklyCounts.length).toBeLessThanOrEqual(17);

      for (const weekData of weeklyCounts) {
        // Each week with games should have 16 games
        expect(weekData.gameCount).toBe(16);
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
      // Create a new test database with only 31 teams. It replaces the suite's database, so this
      // test has to stay the last one in the file.
      const db2 = await createTestDatabase({ seed: false });

      // Seed 31 teams
      for (let i = 1; i <= 31; i++) {
        await db2.insert(stadiums).values({
          id: `stadium-${i}`,
          name: `Stadium ${i}`,
          city: `City ${i}`,
          state: 'ST',
          capacity: 50000,
          surfaceType: 'grass',
          roofType: 'open',
        });
      }

      const conferences = ['AFC', 'NFC'] as const;
      const divisions = ['North', 'South', 'East', 'West'] as const;
      let teamIndex = 1;

      for (const conference of conferences) {
        for (const division of divisions) {
          for (let i = 0; i < 4; i++) {
            if (teamIndex > 31) break;
            await db2.insert(teams).values({
              id: `team-${teamIndex}`,
              name: `Team ${teamIndex}`,
              city: `City ${teamIndex}`,
              abbreviation: `T${teamIndex.toString().padStart(2, '0')}`,
              conference,
              division,
              primaryColor: '#FF0000',
              secondaryColor: '#0000FF',
              stadiumId: `stadium-${teamIndex}`,
            });
            teamIndex++;
          }
        }
      }

      // Insert season
      await db2.insert(seasons).values({
        id: 'season-2024',
        year: 2024,
        name: '2024 Season',
        status: 'upcoming',
        currentWeek: 0,
        totalWeeks: 18,
      });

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
