import type { Game } from '@endzone/database/schema/games';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { SeasonManagementService } from './seasonManagementService';
import type { IGameRepository } from '../../repositories/game/iGameRepository';
import type { ISeasonRepository } from '../../repositories/season/iSeasonRepository';
import type { ITeamRepository } from '../../repositories/team/iTeamRepository';

// Helper to create mock game
const createMockGame = (
  id: string,
  status: Game['status'],
  week: number,
  seasonId: string
): Game => ({
  id,
  homeTeamId: `team-${id}`,
  awayTeamId: `team-${parseInt(id) + 100}`,
  stadiumId: 'stadium-1',
  seasonId,
  scheduledDate: '2024-10-01',
  week,
  playoffRound: null,
  status,
  homeScore: 10,
  awayScore: 7,
  quarter: status === 'completed' ? 4 : 3,
  timeRemaining: status === 'completed' ? '00:00' : '05:00',
  possession: null,
  createdAt: '2024-10-01T12:00:00Z',
  updatedAt: '2024-10-01T12:30:00Z',
});

// Helper to create mock team
const createMockTeam = (id: string) => ({
  id: `team-${id}`,
  name: `Team ${id}`,
  city: `City ${id}`,
  abbreviation: `T${id.padStart(2, '0')}`,
  conference: 'AFC' as const,
  division: 'North' as const,
  primaryColor: '#FF0000',
  secondaryColor: '#0000FF',
  logoUrl: `logo${id}.png`,
  stadiumId: `stadium-${id}`,
  createdAt: '2024-01-01T00:00:00Z',
  updatedAt: '2024-01-01T00:00:00Z',
});

describe('SeasonManagementService', () => {
  let mockGameRepo: IGameRepository;
  let mockTeamRepo: ITeamRepository;
  let mockSeasonRepo: ISeasonRepository;
  let service: SeasonManagementService;

  beforeEach(() => {
    mockGameRepo = { findByWeek: vi.fn() } as unknown as IGameRepository;
    mockTeamRepo = { findAll: vi.fn() } as unknown as ITeamRepository;
    mockSeasonRepo = { updateCurrentWeek: vi.fn() } as unknown as ISeasonRepository;
    service = new SeasonManagementService(mockGameRepo, mockTeamRepo, mockSeasonRepo);
  });

  describe('advanceWeek', () => {
    it('should complete in-progress games and advance week', async () => {
      const seasonId = 'season-2024';
      const currentWeek = 5;
      const inProgressGames = [createMockGame('1', 'in_progress', currentWeek, seasonId)];

      vi.mocked(mockGameRepo.findByWeek).mockResolvedValue(inProgressGames);
      const completeGamesFn = vi.fn();

      const result = await service.advanceWeek(seasonId, currentWeek, completeGamesFn);

      expect(mockGameRepo.findByWeek).toHaveBeenCalledWith(currentWeek, seasonId);
      expect(completeGamesFn).toHaveBeenCalledWith(inProgressGames);
      expect(mockSeasonRepo.updateCurrentWeek).toHaveBeenCalledWith(seasonId, 6);
      expect(result).toEqual({ previousWeek: 5, currentWeek: 6, seasonId, completedGames: 1 });
    });

    it('should advance week when no games are in progress', async () => {
      const seasonId = 'season-2024';
      const currentWeek = 5;

      vi.mocked(mockGameRepo.findByWeek).mockResolvedValue([]);
      const completeGamesFn = vi.fn();

      const result = await service.advanceWeek(seasonId, currentWeek, completeGamesFn);

      expect(completeGamesFn).not.toHaveBeenCalled();
      expect(result.completedGames).toBe(0);
    });

    it('should filter out completed games when advancing week', async () => {
      const seasonId = 'season-2024';
      const currentWeek = 5;
      const games = [
        createMockGame('1', 'in_progress', currentWeek, seasonId),
        createMockGame('2', 'completed', currentWeek, seasonId),
      ];

      vi.mocked(mockGameRepo.findByWeek).mockResolvedValue(games);
      const completeGamesFn = vi.fn();

      const result = await service.advanceWeek(seasonId, currentWeek, completeGamesFn);

      expect(completeGamesFn).toHaveBeenCalledWith([games[0]]);
      expect(result.completedGames).toBe(1);
    });
  });

  describe('resetSeason', () => {
    beforeEach(() => {
      vi.mocked(mockTeamRepo.findAll).mockResolvedValue([createMockTeam('1')]);
    });

    it('should delete games, initialize stats, regenerate schedule, and reset week', async () => {
      const seasonId = 'season-2024';
      const seasonYear = 2024;
      const deleteGamesFn = vi.fn();
      const insertTeamStatsFn = vi.fn();
      const regenerateScheduleFn = vi
        .fn()
        .mockResolvedValue({ gamesGenerated: 256, teamsScheduled: 32 });

      const result = await service.resetSeason(
        seasonId,
        seasonYear,
        deleteGamesFn,
        insertTeamStatsFn,
        regenerateScheduleFn
      );

      expect(deleteGamesFn).toHaveBeenCalledWith(seasonId);
      expect(insertTeamStatsFn).toHaveBeenCalled();
      expect(regenerateScheduleFn).toHaveBeenCalledWith(seasonId, seasonYear);
      expect(mockSeasonRepo.updateCurrentWeek).toHaveBeenCalledWith(seasonId, 1);
      expect(result).toEqual({ seasonId, gamesGenerated: 256, teamsScheduled: 32 });
    });

    it('should call callbacks in correct order during reset', async () => {
      const seasonId = 'season-2024';
      const seasonYear = 2024;
      const deleteGamesFn = vi.fn();
      const insertTeamStatsFn = vi.fn();
      const regenerateScheduleFn = vi
        .fn()
        .mockResolvedValue({ gamesGenerated: 256, teamsScheduled: 32 });
      const callOrder: string[] = [];

      deleteGamesFn.mockImplementation(async () => callOrder.push('delete'));
      insertTeamStatsFn.mockImplementation(async () => callOrder.push('insert'));
      regenerateScheduleFn.mockImplementation(async () => {
        callOrder.push('regenerate');
        return { gamesGenerated: 256, teamsScheduled: 32 };
      });

      await service.resetSeason(
        seasonId,
        seasonYear,
        deleteGamesFn,
        insertTeamStatsFn,
        regenerateScheduleFn
      );

      expect(callOrder).toEqual(['delete', 'insert', 'regenerate']);
    });
  });

  describe('initializeTeamStats', () => {
    it('should create stats for all teams with zero values', async () => {
      const seasonId = 'season-2024';
      const teams = [createMockTeam('1'), createMockTeam('2')];

      vi.mocked(mockTeamRepo.findAll).mockResolvedValue(teams);
      const insertTeamStatsFn = vi.fn();

      const result = await service.initializeTeamStats(seasonId, insertTeamStatsFn);

      expect(mockTeamRepo.findAll).toHaveBeenCalled();
      expect(insertTeamStatsFn).toHaveBeenCalledWith(
        expect.arrayContaining([
          expect.objectContaining({
            teamId: 'team-1',
            seasonId,
            wins: 0,
            losses: 0,
            ties: 0,
            pointsFor: 0,
            pointsAgainst: 0,
          }),
          expect.objectContaining({
            teamId: 'team-2',
            seasonId,
            wins: 0,
            losses: 0,
            ties: 0,
            pointsFor: 0,
            pointsAgainst: 0,
          }),
        ])
      );
      expect(result).toHaveLength(2);
    });

    it('should handle empty teams list', async () => {
      const seasonId = 'season-2024';

      vi.mocked(mockTeamRepo.findAll).mockResolvedValue([]);
      const insertTeamStatsFn = vi.fn();

      const result = await service.initializeTeamStats(seasonId, insertTeamStatsFn);

      expect(insertTeamStatsFn).toHaveBeenCalledWith([]);
      expect(result).toHaveLength(0);
    });
  });
});
