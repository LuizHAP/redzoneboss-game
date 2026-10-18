import { players } from '@endzone/database/schema/players';
import type { NewPlayer } from '@endzone/database/schema/players';
import { playerStats } from '@endzone/database/schema/playerStats';
import type { NewPlayerStats } from '@endzone/database/schema/playerStats';
import { seasons } from '@endzone/database/schema/seasons';
import { stadiums } from '@endzone/database/schema/stadiums';
import { teams } from '@endzone/database/schema/teams';
import { createTestDatabase } from '@endzone/database/testing/testDatabase';
import type { Database } from '@endzone/database/types';
import { afterEach, beforeAll, describe, expect, it } from 'vitest';

import { DrizzlePlayerStatsRepository } from './drizzlePlayerStatsRepository';

/**
 * Helper function to seed test data
 */
async function seedTestData(db: Database): Promise<{
  teamId: string;
  playerId: string;
  seasonId: string;
}> {
  const stadiumId = 'stadium-1';
  const teamId = 'team-1';
  const playerId = 'player-1';
  const seasonId = 'season-2024';

  // Insert stadium
  await db.insert(stadiums).values({
    id: stadiumId,
    name: 'Test Stadium',
    city: 'Test City',
    state: 'TS',
    capacity: 50000,
    surfaceType: 'grass',
    roofType: 'open',
  });

  // Insert team
  await db.insert(teams).values({
    id: teamId,
    name: 'Test Team',
    city: 'Test City',
    abbreviation: 'TST',
    conference: 'AFC',
    division: 'East',
    primaryColor: '#FF0000',
    secondaryColor: '#0000FF',
    stadiumId,
  });

  // Insert season
  await db.insert(seasons).values({
    id: seasonId,
    year: 2024,
    name: '2024 NFL Season',
    status: 'regular',
  });

  // Insert player
  const playerData: NewPlayer = {
    id: playerId,
    firstName: 'Tom',
    lastName: 'Brady',
    position: 'QB',
    teamId,
    number: 12,
    age: 45,
    height: 76,
    weight: 225,
    college: 'Michigan',
    experience: 23,
    overallRating: 95,
    salary: 30000000,
    contractYears: 1,
  };

  await db.insert(players).values(playerData);

  return { teamId, playerId, seasonId };
}

describe('DrizzlePlayerStatsRepository', () => {
  let repository: DrizzlePlayerStatsRepository;
  let db: Database;

  beforeAll(async () => {
    db = await createTestDatabase({ seed: false });
    repository = new DrizzlePlayerStatsRepository(db);
  });

  afterEach(async () => {
    // Clean up tables between tests (in correct order due to foreign keys)
    await db.delete(playerStats);
    await db.delete(players);
    await db.delete(teams);
    await db.delete(seasons);
    await db.delete(stadiums);
  });

  describe('findById', () => {
    it('should return player stats when found', async () => {
      const { playerId, seasonId } = await seedTestData(db);

      const statsData: NewPlayerStats = {
        playerId,
        seasonId,
        gamesPlayed: 16,
        passingYards: 5000,
        passingTouchdowns: 40,
        interceptions: 10,
        completions: 400,
        attempts: 600,
      };

      await db.insert(playerStats).values(statsData);

      const result = await repository.findById(playerId, seasonId);

      expect(result).not.toBeNull();
      expect(result?.playerId).toBe(playerId);
      expect(result?.seasonId).toBe(seasonId);
      expect(result?.passingYards).toBe(5000);
      expect(result?.passingTouchdowns).toBe(40);
    });

    it('should return null when stats not found', async () => {
      const result = await repository.findById('nonexistent', 'season-2024');
      expect(result).toBeNull();
    });
  });

  describe('findByPlayerAndSeason', () => {
    it('should return player stats for a season', async () => {
      const { playerId, seasonId } = await seedTestData(db);

      const statsData: NewPlayerStats = {
        playerId,
        seasonId,
        gamesPlayed: 16,
        rushingYards: 1200,
        rushingTouchdowns: 10,
        carries: 250,
      };

      await db.insert(playerStats).values(statsData);

      const result = await repository.findByPlayerAndSeason(playerId, seasonId);

      expect(result).not.toBeNull();
      expect(result?.playerId).toBe(playerId);
      expect(result?.seasonId).toBe(seasonId);
      expect(result?.rushingYards).toBe(1200);
    });

    it('should return null when no stats for player in season', async () => {
      const { playerId } = await seedTestData(db);
      const result = await repository.findByPlayerAndSeason(playerId, 'season-2025');
      expect(result).toBeNull();
    });
  });

  describe('findByTeamAndSeason', () => {
    it('should return all player stats for a team in a season', async () => {
      const { teamId, seasonId } = await seedTestData(db);

      // Insert multiple players
      await db.insert(players).values([
        {
          id: 'player-2',
          firstName: 'Rob',
          lastName: 'Gronkowski',
          position: 'TE',
          teamId,
          number: 87,
          age: 33,
          height: 78,
          weight: 265,
          college: 'Arizona',
          experience: 11,
          overallRating: 90,
          salary: 10000000,
          contractYears: 2,
        },
        {
          id: 'player-3',
          firstName: 'Julian',
          lastName: 'Edelman',
          position: 'WR',
          teamId,
          number: 11,
          age: 36,
          height: 70,
          weight: 198,
          college: 'Kent State',
          experience: 12,
          overallRating: 85,
          salary: 8000000,
          contractYears: 1,
        },
      ]);

      // Insert stats for all players
      await db.insert(playerStats).values([
        { playerId: 'player-1', seasonId, gamesPlayed: 16, receivingYards: 1000 },
        { playerId: 'player-2', seasonId, gamesPlayed: 16, receivingYards: 1200 },
        { playerId: 'player-3', seasonId, gamesPlayed: 16, receivingYards: 900 },
      ]);

      const result = await repository.findByTeamAndSeason(teamId, seasonId);

      expect(result).toHaveLength(3);
      expect(result.every((s) => s.seasonId === seasonId)).toBe(true);
    });

    it('should return empty array when team has no stats for season', async () => {
      const { teamId } = await seedTestData(db);
      const result = await repository.findByTeamAndSeason(teamId, 'season-2025');
      expect(result).toHaveLength(0);
    });
  });

  describe('findBySeason', () => {
    it('should return all player stats for a season', async () => {
      const { teamId, seasonId } = await seedTestData(db);

      // Insert additional players
      await db.insert(players).values([
        {
          id: 'player-2',
          firstName: 'Patrick',
          lastName: 'Mahomes',
          position: 'QB',
          teamId,
          number: 15,
          age: 28,
          height: 75,
          weight: 230,
          college: 'Texas Tech',
          experience: 6,
          overallRating: 98,
          salary: 45000000,
          contractYears: 5,
        },
      ]);

      await db.insert(playerStats).values([
        { playerId: 'player-1', seasonId, gamesPlayed: 16, passingYards: 5000 },
        { playerId: 'player-2', seasonId, gamesPlayed: 16, rushingYards: 1200 },
      ]);

      const result = await repository.findBySeason(seasonId);

      expect(result).toHaveLength(2);
      expect(result.every((s) => s.seasonId === seasonId)).toBe(true);
    });

    it('should return empty array when no stats for season', async () => {
      const result = await repository.findBySeason('season-2025');
      expect(result).toHaveLength(0);
    });
  });

  describe('findLeaders', () => {
    it('should return leaders for passing yards', async () => {
      const { teamId, seasonId } = await seedTestData(db);

      // Insert additional players
      await db.insert(players).values([
        {
          id: 'player-2',
          firstName: 'Patrick',
          lastName: 'Mahomes',
          position: 'QB',
          teamId,
          number: 15,
          age: 28,
          height: 75,
          weight: 230,
          college: 'Texas Tech',
          experience: 6,
          overallRating: 98,
          salary: 45000000,
          contractYears: 5,
        },
        {
          id: 'player-3',
          firstName: 'Josh',
          lastName: 'Allen',
          position: 'QB',
          teamId,
          number: 17,
          age: 27,
          height: 77,
          weight: 237,
          college: 'Wyoming',
          experience: 5,
          overallRating: 94,
          salary: 25000000,
          contractYears: 3,
        },
      ]);

      // Insert stats
      await db.insert(playerStats).values([
        {
          playerId: 'player-1',
          seasonId,
          gamesPlayed: 16,
          passingYards: 5000,
          passingTouchdowns: 40,
        },
        {
          playerId: 'player-2',
          seasonId,
          gamesPlayed: 16,
          passingYards: 5500,
          passingTouchdowns: 50,
        },
        {
          playerId: 'player-3',
          seasonId,
          gamesPlayed: 16,
          passingYards: 4500,
          passingTouchdowns: 35,
        },
      ]);

      const result = await repository.findLeaders(seasonId, 'passingYards', 3);

      expect(result).toHaveLength(3);
      expect(result[0]?.passingYards).toBe(5500); // Mahomes
      expect(result[1]?.passingYards).toBe(5000); // Brady
      expect(result[2]?.passingYards).toBe(4500); // Allen
    });

    it('should return leaders for passing touchdowns', async () => {
      const { teamId, seasonId } = await seedTestData(db);

      // Insert additional players
      await db.insert(players).values([
        {
          id: 'player-2',
          firstName: 'Patrick',
          lastName: 'Mahomes',
          position: 'QB',
          teamId,
          number: 15,
          age: 28,
          height: 75,
          weight: 230,
          college: 'Texas Tech',
          experience: 6,
          overallRating: 98,
          salary: 45000000,
          contractYears: 5,
        },
        {
          id: 'player-3',
          firstName: 'Josh',
          lastName: 'Allen',
          position: 'QB',
          teamId,
          number: 17,
          age: 27,
          height: 77,
          weight: 237,
          college: 'Wyoming',
          experience: 5,
          overallRating: 94,
          salary: 25000000,
          contractYears: 3,
        },
      ]);

      await db.insert(playerStats).values([
        {
          playerId: 'player-1',
          seasonId,
          gamesPlayed: 16,
          passingYards: 5000,
          passingTouchdowns: 40,
        },
        {
          playerId: 'player-2',
          seasonId,
          gamesPlayed: 16,
          passingYards: 5500,
          passingTouchdowns: 50,
        },
        {
          playerId: 'player-3',
          seasonId,
          gamesPlayed: 16,
          passingYards: 4500,
          passingTouchdowns: 35,
        },
      ]);

      const result = await repository.findLeaders(seasonId, 'passingTouchdowns', 3);

      expect(result).toHaveLength(3);
      expect(result[0]?.passingTouchdowns).toBe(50);
      expect(result[1]?.passingTouchdowns).toBe(40);
      expect(result[2]?.passingTouchdowns).toBe(35);
    });

    it('should limit results', async () => {
      const { teamId, seasonId } = await seedTestData(db);

      // Insert additional players
      await db.insert(players).values([
        {
          id: 'player-2',
          firstName: 'Patrick',
          lastName: 'Mahomes',
          position: 'QB',
          teamId,
          number: 15,
          age: 28,
          height: 75,
          weight: 230,
          college: 'Texas Tech',
          experience: 6,
          overallRating: 98,
          salary: 45000000,
          contractYears: 5,
        },
        {
          id: 'player-3',
          firstName: 'Josh',
          lastName: 'Allen',
          position: 'QB',
          teamId,
          number: 17,
          age: 27,
          height: 77,
          weight: 237,
          college: 'Wyoming',
          experience: 5,
          overallRating: 94,
          salary: 25000000,
          contractYears: 3,
        },
      ]);

      await db.insert(playerStats).values([
        {
          playerId: 'player-1',
          seasonId,
          gamesPlayed: 16,
          passingYards: 5000,
          passingTouchdowns: 40,
        },
        {
          playerId: 'player-2',
          seasonId,
          gamesPlayed: 16,
          passingYards: 5500,
          passingTouchdowns: 50,
        },
        {
          playerId: 'player-3',
          seasonId,
          gamesPlayed: 16,
          passingYards: 4500,
          passingTouchdowns: 35,
        },
      ]);

      const result = await repository.findLeaders(seasonId, 'passingYards', 2);

      expect(result).toHaveLength(2);
      expect(result[0]?.passingYards).toBe(5500);
      expect(result[1]?.passingYards).toBe(5000);
    });

    it('should throw error for invalid stat type', async () => {
      const { teamId, seasonId } = await seedTestData(db);

      // Insert additional players
      await db.insert(players).values([
        {
          id: 'player-2',
          firstName: 'Patrick',
          lastName: 'Mahomes',
          position: 'QB',
          teamId,
          number: 15,
          age: 28,
          height: 75,
          weight: 230,
          college: 'Texas Tech',
          experience: 6,
          overallRating: 98,
          salary: 45000000,
          contractYears: 5,
        },
        {
          id: 'player-3',
          firstName: 'Josh',
          lastName: 'Allen',
          position: 'QB',
          teamId,
          number: 17,
          age: 27,
          height: 77,
          weight: 237,
          college: 'Wyoming',
          experience: 5,
          overallRating: 94,
          salary: 25000000,
          contractYears: 3,
        },
      ]);

      await db.insert(playerStats).values([
        {
          playerId: 'player-1',
          seasonId,
          gamesPlayed: 16,
          passingYards: 5000,
          passingTouchdowns: 40,
        },
        {
          playerId: 'player-2',
          seasonId,
          gamesPlayed: 16,
          passingYards: 5500,
          passingTouchdowns: 50,
        },
        {
          playerId: 'player-3',
          seasonId,
          gamesPlayed: 16,
          passingYards: 4500,
          passingTouchdowns: 35,
        },
      ]);

      await expect(repository.findLeaders(seasonId, 'invalidStat', 10)).rejects.toThrow(
        'Invalid stat type: invalidStat'
      );
    });
  });

  describe('upsert', () => {
    it('should insert new stats', async () => {
      const { playerId, seasonId } = await seedTestData(db);

      const statsData: NewPlayerStats[] = [
        {
          playerId,
          seasonId,
          gamesPlayed: 16,
          passingYards: 5000,
          passingTouchdowns: 40,
        },
      ];

      await repository.upsert(statsData);

      const result = await repository.findById(playerId, seasonId);
      expect(result).not.toBeNull();
      expect(result?.passingYards).toBe(5000);
    });

    it('should update existing stats', async () => {
      const { playerId, seasonId } = await seedTestData(db);

      // Insert initial stats
      const initialStats: NewPlayerStats = {
        playerId,
        seasonId,
        gamesPlayed: 8,
        passingYards: 2500,
        passingTouchdowns: 20,
      };

      await db.insert(playerStats).values(initialStats);

      // Upsert with updated values
      const updatedStats: NewPlayerStats[] = [
        {
          playerId,
          seasonId,
          gamesPlayed: 16,
          passingYards: 5000,
          passingTouchdowns: 40,
        },
      ];

      await repository.upsert(updatedStats);

      const result = await repository.findById(playerId, seasonId);
      expect(result?.passingYards).toBe(5000);
      expect(result?.passingTouchdowns).toBe(40);
    });

    it('should handle empty array', async () => {
      // Should not throw
      await repository.upsert([]);
    });
  });

  describe('incrementMany', () => {
    it('should insert new stats when no row exists', async () => {
      const { playerId, seasonId } = await seedTestData(db);

      await repository.incrementMany([
        {
          playerId,
          seasonId,
          gamesPlayed: 1,
          passingYards: 300,
          passingTouchdowns: 3,
        },
      ]);

      const result = await repository.findById(playerId, seasonId);
      expect(result?.gamesPlayed).toBe(1);
      expect(result?.passingYards).toBe(300);
      expect(result?.passingTouchdowns).toBe(3);
    });

    it('should ADD deltas onto existing season totals (week-over-week accumulation)', async () => {
      const { playerId, seasonId } = await seedTestData(db);

      // Week 1
      await repository.incrementMany([
        {
          playerId,
          seasonId,
          gamesPlayed: 1,
          passingYards: 300,
          passingTouchdowns: 3,
          attempts: 30,
          completions: 20,
        },
      ]);

      // Week 2 — must be summed, never replace week 1
      await repository.incrementMany([
        {
          playerId,
          seasonId,
          gamesPlayed: 1,
          passingYards: 250,
          passingTouchdowns: 1,
          attempts: 28,
          completions: 17,
        },
      ]);

      const result = await repository.findById(playerId, seasonId);
      expect(result?.gamesPlayed).toBe(2);
      expect(result?.passingYards).toBe(550);
      expect(result?.passingTouchdowns).toBe(4);
      expect(result?.attempts).toBe(58);
      expect(result?.completions).toBe(37);
    });

    it('should handle empty array', async () => {
      await repository.incrementMany([]);
    });
  });

  describe('createMany', () => {
    it('should insert multiple stats', async () => {
      const { teamId, seasonId } = await seedTestData(db);

      // Insert additional players
      await db.insert(players).values([
        {
          id: 'player-2',
          firstName: 'Patrick',
          lastName: 'Mahomes',
          position: 'QB',
          teamId,
          number: 15,
          age: 28,
          height: 75,
          weight: 230,
          college: 'Texas Tech',
          experience: 6,
          overallRating: 98,
          salary: 45000000,
          contractYears: 5,
        },
        {
          id: 'player-3',
          firstName: 'Josh',
          lastName: 'Allen',
          position: 'QB',
          teamId,
          number: 17,
          age: 27,
          height: 77,
          weight: 237,
          college: 'Wyoming',
          experience: 5,
          overallRating: 94,
          salary: 25000000,
          contractYears: 3,
        },
      ]);

      const statsData: NewPlayerStats[] = [
        { playerId: 'player-1', seasonId, gamesPlayed: 16, passingYards: 5000 },
        { playerId: 'player-2', seasonId, gamesPlayed: 16, passingYards: 4500 },
        { playerId: 'player-3', seasonId, gamesPlayed: 16, passingYards: 4000 },
      ];

      await repository.createMany(statsData);

      const result = await repository.findBySeason(seasonId);
      expect(result).toHaveLength(3);
    });

    it('should handle empty array', async () => {
      // Should not throw
      await repository.createMany([]);
    });
  });

  describe('deleteBySeason', () => {
    it('should delete all stats for a season', async () => {
      const { teamId, seasonId } = await seedTestData(db);

      // Insert additional players
      await db.insert(players).values([
        {
          id: 'player-2',
          firstName: 'Patrick',
          lastName: 'Mahomes',
          position: 'QB',
          teamId,
          number: 15,
          age: 28,
          height: 75,
          weight: 230,
          college: 'Texas Tech',
          experience: 6,
          overallRating: 98,
          salary: 45000000,
          contractYears: 5,
        },
      ]);

      await db.insert(playerStats).values([
        { playerId: 'player-1', seasonId, gamesPlayed: 16 },
        { playerId: 'player-2', seasonId, gamesPlayed: 16 },
      ]);

      await repository.deleteBySeason(seasonId);

      const result = await repository.findBySeason(seasonId);
      expect(result).toHaveLength(0);
    });
  });
});
