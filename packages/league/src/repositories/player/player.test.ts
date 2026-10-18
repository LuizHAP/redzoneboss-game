import { players } from '@endzone/database/schema/players';
import type { NewPlayer } from '@endzone/database/schema/players';
import { stadiums } from '@endzone/database/schema/stadiums';
import { teams } from '@endzone/database/schema/teams';
import { createTestDatabase } from '@endzone/database/testing/testDatabase';
import type { Database } from '@endzone/database/types';
import { beforeAll, afterEach, describe, expect, it } from 'vitest';

import { DrizzlePlayerRepository } from './drizzlePlayerRepository';

/**
 * Helper function to seed test data
 */
async function seedTestData(db: Database): Promise<{
  teamId: string;
}> {
  const stadiumId = 'stadium-1';
  const teamId = 'team-1';

  // Insert stadium first (required by teams foreign key)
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

  return { teamId };
}

describe('DrizzlePlayerRepository', () => {
  let repository: DrizzlePlayerRepository;
  let db: Database;

  beforeAll(async () => {
    db = await createTestDatabase({ seed: false });
    repository = new DrizzlePlayerRepository(db);
  });

  afterEach(async () => {
    // Clean up tables between tests (in correct order due to foreign keys)
    await db.delete(players);
    await db.delete(teams);
    await db.delete(stadiums);
  });

  describe('findById', () => {
    it('should return player when found', async () => {
      const { teamId } = await seedTestData(db);

      const playerData: NewPlayer = {
        id: 'player-1',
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

      const result = await repository.findById('player-1');

      expect(result).not.toBeNull();
      expect(result?.id).toBe('player-1');
      expect(result?.firstName).toBe('Tom');
      expect(result?.lastName).toBe('Brady');
    });

    it('should return null when player not found', async () => {
      const result = await repository.findById('nonexistent');
      expect(result).toBeNull();
    });
  });

  describe('findByTeam', () => {
    it('should return players for a team', async () => {
      const { teamId } = await seedTestData(db);

      await db.insert(players).values([
        {
          id: 'player-1',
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
        },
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
      ]);

      const result = await repository.findByTeam(teamId);

      expect(result).toHaveLength(2);
      expect(result.every((p) => p.teamId === teamId)).toBe(true);
    });

    it('should return empty array when team has no players', async () => {
      const { teamId } = await seedTestData(db);
      const result = await repository.findByTeam(teamId);
      expect(result).toHaveLength(0);
    });
  });

  describe('findAll', () => {
    it('should return all players', async () => {
      const { teamId } = await seedTestData(db);

      await db.insert(players).values([
        {
          id: 'player-1',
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
        },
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
      ]);

      const result = await repository.findAll();

      expect(result).toHaveLength(2);
    });

    it('should return empty array when no players', async () => {
      const result = await repository.findAll();
      expect(result).toHaveLength(0);
    });
  });

  describe('updateOvr', () => {
    it('should update player overall rating', async () => {
      const { teamId } = await seedTestData(db);

      await db.insert(players).values({
        id: 'player-1',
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
      });

      await repository.updateOvr('player-1', 97);

      const player = await repository.findById('player-1');
      expect(player?.overallRating).toBe(97);
    });

    it('should update updatedAt timestamp', async () => {
      const { teamId } = await seedTestData(db);

      await db.insert(players).values({
        id: 'player-1',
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
        updatedAt: '2024-01-01T00:00:00.000Z',
      });

      await repository.updateOvr('player-1', 96);

      const player = await repository.findById('player-1');
      expect(player?.updatedAt).not.toBe('2024-01-01T00:00:00.000Z');
    });
  });
});
