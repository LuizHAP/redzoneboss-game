import { stadiums } from '@endzone/database/schema/stadiums';
import { teams } from '@endzone/database/schema/teams';
import type { NewTeam } from '@endzone/database/schema/teams';
import { createTestDatabase } from '@endzone/database/testing/testDatabase';
import type { Database } from '@endzone/database/types';
import { beforeAll, afterEach, describe, expect, it } from 'vitest';

import { DrizzleTeamRepository } from './drizzleTeamRepository';

async function seedTestData(db: Database): Promise<{ stadiumId: string }> {
  const stadiumId = 'stadium-1';

  await db.insert(stadiums).values({
    id: stadiumId,
    name: 'Test Stadium',
    city: 'Test City',
    state: 'TS',
    capacity: 50000,
    surfaceType: 'grass',
    roofType: 'open',
  });

  return { stadiumId };
}

describe('DrizzleTeamRepository', () => {
  let repository: DrizzleTeamRepository;
  let db: Database;

  beforeAll(async () => {
    db = await createTestDatabase({ seed: false });
    repository = new DrizzleTeamRepository(db);
  });

  afterEach(async () => {
    await db.delete(teams);
    await db.delete(stadiums);
  });

  describe('findById', () => {
    it('should return team when found', async () => {
      const { stadiumId } = await seedTestData(db);

      const teamData: NewTeam = {
        id: 'team-1',
        name: 'Test Team',
        city: 'Test City',
        abbreviation: 'TST',
        conference: 'AFC',
        division: 'East',
        primaryColor: '#FF0000',
        secondaryColor: '#0000FF',
        stadiumId,
      };

      await db.insert(teams).values(teamData);

      const result = await repository.findById('team-1');

      expect(result).not.toBeNull();
      expect(result?.id).toBe('team-1');
      expect(result?.name).toBe('Test Team');
    });

    it('should return null when team not found', async () => {
      const result = await repository.findById('nonexistent');
      expect(result).toBeNull();
    });
  });

  describe('findAll', () => {
    it('should return all teams', async () => {
      const { stadiumId } = await seedTestData(db);

      await db.insert(teams).values([
        {
          id: 'team-1',
          name: 'Team 1',
          city: 'City 1',
          abbreviation: 'T1',
          conference: 'AFC',
          division: 'East',
          primaryColor: '#FF0000',
          secondaryColor: '#0000FF',
          stadiumId,
        },
        {
          id: 'team-2',
          name: 'Team 2',
          city: 'City 2',
          abbreviation: 'T2',
          conference: 'NFC',
          division: 'West',
          primaryColor: '#00FF00',
          secondaryColor: '#0000FF',
          stadiumId,
        },
      ]);

      const result = await repository.findAll();

      expect(result).toHaveLength(2);
    });

    it('should return empty array when no teams', async () => {
      const result = await repository.findAll();
      expect(result).toHaveLength(0);
    });
  });

  describe('findByDivision', () => {
    it('should return teams in division', async () => {
      const { stadiumId } = await seedTestData(db);

      await db.insert(teams).values([
        {
          id: 'team-1',
          name: 'Team 1',
          city: 'City 1',
          abbreviation: 'T1',
          conference: 'AFC',
          division: 'East',
          primaryColor: '#FF0000',
          secondaryColor: '#0000FF',
          stadiumId,
        },
        {
          id: 'team-2',
          name: 'Team 2',
          city: 'City 2',
          abbreviation: 'T2',
          conference: 'AFC',
          division: 'East',
          primaryColor: '#00FF00',
          secondaryColor: '#0000FF',
          stadiumId,
        },
        {
          id: 'team-3',
          name: 'Team 3',
          city: 'City 3',
          abbreviation: 'T3',
          conference: 'AFC',
          division: 'West',
          primaryColor: '#0000FF',
          secondaryColor: '#FF0000',
          stadiumId,
        },
      ]);

      const result = await repository.findByDivision('AFC', 'East');

      expect(result).toHaveLength(2);
      expect(result.every((t) => t.conference === 'AFC' && t.division === 'East')).toBe(true);
    });
  });

  describe('findByConference', () => {
    it('should return teams in conference', async () => {
      const { stadiumId } = await seedTestData(db);

      await db.insert(teams).values([
        {
          id: 'team-1',
          name: 'Team 1',
          city: 'City 1',
          abbreviation: 'T1',
          conference: 'AFC',
          division: 'East',
          primaryColor: '#FF0000',
          secondaryColor: '#0000FF',
          stadiumId,
        },
        {
          id: 'team-2',
          name: 'Team 2',
          city: 'City 2',
          abbreviation: 'T2',
          conference: 'AFC',
          division: 'West',
          primaryColor: '#00FF00',
          secondaryColor: '#0000FF',
          stadiumId,
        },
        {
          id: 'team-3',
          name: 'Team 3',
          city: 'City 3',
          abbreviation: 'T3',
          conference: 'NFC',
          division: 'East',
          primaryColor: '#0000FF',
          secondaryColor: '#FF0000',
          stadiumId,
        },
      ]);

      const result = await repository.findByConference('AFC');

      expect(result).toHaveLength(2);
      expect(result.every((t) => t.conference === 'AFC')).toBe(true);
    });
  });
});
