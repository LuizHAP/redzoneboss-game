import { games } from '@endzone/database/schema/games';
import type { NewGame } from '@endzone/database/schema/games';
import { seasons } from '@endzone/database/schema/seasons';
import { stadiums } from '@endzone/database/schema/stadiums';
import { teams } from '@endzone/database/schema/teams';
import { createTestDatabase } from '@endzone/database/testing/testDatabase';
import type { Database } from '@endzone/database/types';
import { count } from 'drizzle-orm';
import { beforeAll, afterEach, describe, expect, it } from 'vitest';

import { DrizzleGameRepository } from './drizzleGameRepository';

/**
 * Helper function to seed test data
 */
async function seedTestData(db: Database): Promise<{
  stadiumId: string;
  homeTeamId: string;
  awayTeamId: string;
  seasonId: string;
}> {
  const stadiumId = 'stadium-1';
  const homeTeamId = 'team-home';
  const awayTeamId = 'team-away';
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

  // Insert teams
  await db.insert(teams).values([
    {
      id: homeTeamId,
      name: 'Home Team',
      city: 'Home City',
      abbreviation: 'HOM',
      conference: 'AFC',
      division: 'East',
      primaryColor: '#FF0000',
      secondaryColor: '#0000FF',
      stadiumId,
    },
    {
      id: awayTeamId,
      name: 'Away Team',
      city: 'Away City',
      abbreviation: 'AWY',
      conference: 'AFC',
      division: 'East',
      primaryColor: '#00FF00',
      secondaryColor: '#0000FF',
      stadiumId,
    },
  ]);

  // Insert season
  await db.insert(seasons).values({
    id: seasonId,
    year: 2024,
    name: '2024 Season',
    status: 'regular',
  });

  return { stadiumId, homeTeamId, awayTeamId, seasonId };
}

describe('DrizzleGameRepository', () => {
  let repository: DrizzleGameRepository;
  let db: Database;

  beforeAll(async () => {
    db = await createTestDatabase({ seed: false });
    repository = new DrizzleGameRepository(db);
  });

  afterEach(async () => {
    // Clean up tables between tests
    await db.delete(games);
    await db.delete(teams);
    await db.delete(seasons);
    await db.delete(stadiums);
  });

  describe('findById', () => {
    it('should return game when found', async () => {
      const { stadiumId, homeTeamId, awayTeamId, seasonId } = await seedTestData(db);

      const gameData: NewGame = {
        id: 'game-1',
        homeTeamId,
        awayTeamId,
        stadiumId,
        seasonId,
        scheduledDate: '2024-09-08',
        week: 1,
        status: 'scheduled',
      };

      await db.insert(games).values(gameData);

      const result = await repository.findById('game-1');

      expect(result).not.toBeNull();
      expect(result?.id).toBe('game-1');
      expect(result?.homeTeamId).toBe(homeTeamId);
      expect(result?.awayTeamId).toBe(awayTeamId);
    });

    it('should return null when game not found', async () => {
      const result = await repository.findById('nonexistent');
      expect(result).toBeNull();
    });
  });

  describe('findByWeek', () => {
    it('should return games for specific week and season', async () => {
      const { stadiumId, homeTeamId, awayTeamId, seasonId } = await seedTestData(db);

      // Insert games for week 1
      await db.insert(games).values([
        {
          id: 'game-1',
          homeTeamId,
          awayTeamId,
          stadiumId,
          seasonId,
          scheduledDate: '2024-09-08',
          week: 1,
          status: 'scheduled',
        },
        {
          id: 'game-2',
          homeTeamId: awayTeamId,
          awayTeamId: homeTeamId,
          stadiumId,
          seasonId,
          scheduledDate: '2024-09-08',
          week: 1,
          status: 'scheduled',
        },
        {
          id: 'game-3',
          homeTeamId,
          awayTeamId,
          stadiumId,
          seasonId,
          scheduledDate: '2024-09-15',
          week: 2,
          status: 'scheduled',
        },
      ]);

      const week1Games = await repository.findByWeek(1, seasonId);

      expect(week1Games).toHaveLength(2);
      expect(week1Games.every((g) => g.week === 1)).toBe(true);
    });

    it('should return empty array when no games for week', async () => {
      const { seasonId } = await seedTestData(db);

      const result = await repository.findByWeek(5, seasonId);
      expect(result).toHaveLength(0);
    });
  });

  describe('create', () => {
    it('should create a game and return it with id', async () => {
      const { stadiumId, homeTeamId, awayTeamId, seasonId } = await seedTestData(db);

      const gameData: NewGame = {
        id: 'game-new',
        homeTeamId,
        awayTeamId,
        stadiumId,
        seasonId,
        scheduledDate: '2024-09-08',
        week: 1,
        status: 'scheduled',
      };

      const result = await repository.create(gameData);

      expect(result.id).toBe('game-new');
      expect(result.homeTeamId).toBe(homeTeamId);
    });
  });

  describe('updateScore', () => {
    it('should update game score', async () => {
      const { stadiumId, homeTeamId, awayTeamId, seasonId } = await seedTestData(db);

      await db.insert(games).values({
        id: 'game-1',
        homeTeamId,
        awayTeamId,
        stadiumId,
        seasonId,
        scheduledDate: '2024-09-08',
        week: 1,
        status: 'scheduled',
        homeScore: 0,
        awayScore: 0,
      });

      await repository.updateScore('game-1', 24, 17);

      const game = await repository.findById('game-1');
      expect(game?.homeScore).toBe(24);
      expect(game?.awayScore).toBe(17);
    });
  });

  describe('updateStatus', () => {
    it('should update game status', async () => {
      const { stadiumId, homeTeamId, awayTeamId, seasonId } = await seedTestData(db);

      await db.insert(games).values({
        id: 'game-1',
        homeTeamId,
        awayTeamId,
        stadiumId,
        seasonId,
        scheduledDate: '2024-09-08',
        week: 1,
        status: 'scheduled',
      });

      await repository.updateStatus('game-1', 'in_progress');

      const game = await repository.findById('game-1');
      expect(game?.status).toBe('in_progress');
    });
  });

  describe('createMany', () => {
    function buildGames(
      ids: string[],
      ctx: { stadiumId: string; homeTeamId: string; awayTeamId: string; seasonId: string }
    ): NewGame[] {
      return ids.map((id, i) => ({
        id,
        homeTeamId: ctx.homeTeamId,
        awayTeamId: ctx.awayTeamId,
        stadiumId: ctx.stadiumId,
        seasonId: ctx.seasonId,
        scheduledDate: '2024-09-08',
        week: i + 1,
        status: 'scheduled' as const,
      }));
    }

    it('persists every game passed in', async () => {
      const ctx = await seedTestData(db);

      await repository.createMany(buildGames(['bulk-1', 'bulk-2', 'bulk-3'], ctx));

      const rows = await db.select({ id: games.id }).from(games).orderBy(games.id);
      expect(rows.map((r) => r.id)).toEqual(['bulk-1', 'bulk-2', 'bulk-3']);
    });

    it('has the rows readable immediately after it resolves', async () => {
      const ctx = await seedTestData(db);

      await repository.createMany(buildGames(['sync-1', 'sync-2'], ctx));

      expect(await repository.findById('sync-1')).not.toBeNull();
      expect(await repository.findById('sync-2')).not.toBeNull();
    });

    it('preserves per-game field values', async () => {
      const ctx = await seedTestData(db);

      await repository.createMany(buildGames(['field-1', 'field-2'], ctx));

      const first = await repository.findById('field-1');
      const second = await repository.findById('field-2');
      expect(first?.week).toBe(1);
      expect(second?.week).toBe(2);
      expect(first?.homeTeamId).toBe(ctx.homeTeamId);
      expect(second?.seasonId).toBe(ctx.seasonId);
    });

    it('is a no-op for an empty list', async () => {
      await seedTestData(db);

      await repository.createMany([]);

      const [rows] = await db.select({ n: count() }).from(games);
      expect(rows?.n).toBe(0);
    });
  });

  // repository.transaction() previously cast the tx handle to `any`; these tests pin its
  // real behavior so removing the cast is provably inert.
  describe('repository.transaction', () => {
    it('commits the work its callback awaits', async () => {
      const { stadiumId, homeTeamId, awayTeamId, seasonId } = await seedTestData(db);

      await repository.transaction(async (tx) => {
        await tx.insert(games).values({
          id: 'repo-tx-1',
          homeTeamId,
          awayTeamId,
          stadiumId,
          seasonId,
          scheduledDate: '2024-09-08',
          week: 4,
          status: 'scheduled',
        });
      });

      const game = await repository.findById('repo-tx-1');
      expect(game).not.toBeNull();
      expect(game?.week).toBe(4);
    });

    it('writes nothing when its callback throws', async () => {
      const { stadiumId, homeTeamId, awayTeamId, seasonId } = await seedTestData(db);
      const [before] = await db.select({ n: count() }).from(games);

      await expect(
        repository.transaction(async (tx) => {
          await tx.insert(games).values({
            id: 'repo-tx-boom',
            homeTeamId,
            awayTeamId,
            stadiumId,
            seasonId,
            scheduledDate: '2024-09-08',
            week: 4,
            status: 'scheduled',
          });
          throw new Error('boom');
        })
      ).rejects.toThrow('boom');

      const [after] = await db.select({ n: count() }).from(games);
      expect(after?.n).toBe(before?.n);
      expect(await repository.findById('repo-tx-boom')).toBeNull();
    });
  });

  describe('findHeadToHeadGames', () => {
    it('reads the regular-season meetings only, never a playoff game', async () => {
      const { stadiumId, homeTeamId, awayTeamId, seasonId } = await seedTestData(db);
      const meeting = { homeTeamId, awayTeamId, stadiumId, seasonId, scheduledDate: '2024-09-08' };
      await db.insert(games).values([
        { ...meeting, id: 'regular-meeting', week: 3, status: 'completed' },
        {
          ...meeting,
          id: 'playoff-meeting',
          week: 19,
          status: 'completed',
          playoffRound: 'wild_card',
        },
      ]);

      const result = await repository.findHeadToHeadGames(homeTeamId, awayTeamId, seasonId);

      expect(result.map((game) => game.id)).toEqual(['regular-meeting']);
    });
  });

  describe('transaction', () => {
    it('should execute operations in transaction', async () => {
      const { stadiumId, homeTeamId, awayTeamId, seasonId } = await seedTestData(db);

      await db.transaction(async (tx) => {
        await tx.insert(games).values({
          id: 'game-tx',
          homeTeamId,
          awayTeamId,
          stadiumId,
          seasonId,
          scheduledDate: '2024-09-08',
          week: 1,
          status: 'scheduled',
        });
      });

      const game = await repository.findById('game-tx');
      expect(game).not.toBeNull();
    });

    it('should rollback on error', async () => {
      const { stadiumId, homeTeamId, awayTeamId, seasonId } = await seedTestData(db);

      try {
        await db.transaction(async (tx) => {
          await tx.insert(games).values({
            id: 'game-rollback',
            homeTeamId,
            awayTeamId,
            stadiumId,
            seasonId,
            scheduledDate: '2024-09-08',
            week: 1,
            status: 'scheduled',
          });

          // Force rollback by throwing an error
          throw new Error('Intentional rollback');
        });
      } catch (error) {
        // Expected error
        expect((error as Error).message).toBe('Intentional rollback');
      }

      const game = await repository.findById('game-rollback');
      expect(game).toBeNull();
    });
  });
});
