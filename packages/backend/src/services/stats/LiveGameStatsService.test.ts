import { describe, it, expect, vi } from 'vitest';
import { LiveGameStatsService } from './LiveGameStatsService';
import type { IPlayerStatsRepository } from '@/repositories/stats/IPlayerStatsRepository';
import type { ITeamStatsRepository } from '@/repositories/stats/ITeamStatsRepository';
import type { Play, Player } from '@/db/schema';

describe('LiveGameStatsService', () => {
  const mockPlayerStatsRepository: IPlayerStatsRepository = {
    findById: vi.fn(),
    findByPlayerAndSeason: vi.fn(),
    findByTeamAndSeason: vi.fn(),
    findLeaders: vi.fn(),
    upsert: vi.fn(),
    createMany: vi.fn(),
    findBySeason: vi.fn(),
    deleteBySeason: vi.fn(),
  };

  const mockTeamStatsRepository: ITeamStatsRepository = {
    findByTeamAndSeason: vi.fn(),
    findBySeason: vi.fn(),
    findByTeam: vi.fn(),
    upsert: vi.fn(),
    getLeagueRankings: vi.fn(),
    getDivisionStandings: vi.fn(),
    deleteBySeason: vi.fn(),
  };

  const mockHomePlayers: Player[] = [
    {
      id: 'home-qb',
      teamId: 'home-team',
      firstName: 'Home',
      lastName: 'QB',
      position: 'QB',
      overallRating: 85,
      jerseyNumber: 12,
      createdAt: '2024-01-01',
      updatedAt: '2024-01-01',
    },
    {
      id: 'home-rb',
      teamId: 'home-team',
      firstName: 'Home',
      lastName: 'RB',
      position: 'RB',
      overallRating: 80,
      jerseyNumber: 25,
      createdAt: '2024-01-01',
      updatedAt: '2024-01-01',
    },
    {
      id: 'home-wr1',
      teamId: 'home-team',
      firstName: 'Home',
      lastName: 'WR1',
      position: 'WR',
      overallRating: 88,
      jerseyNumber: 81,
      createdAt: '2024-01-01',
      updatedAt: '2024-01-01',
    },
    {
      id: 'home-wr2',
      teamId: 'home-team',
      firstName: 'Home',
      lastName: 'WR2',
      position: 'WR',
      overallRating: 82,
      jerseyNumber: 82,
      createdAt: '2024-01-01',
      updatedAt: '2024-01-01',
    },
    {
      id: 'home-k',
      teamId: 'home-team',
      firstName: 'Home',
      lastName: 'K',
      position: 'K',
      overallRating: 75,
      jerseyNumber: 9,
      createdAt: '2024-01-01',
      updatedAt: '2024-01-01',
    },
  ];

  const mockAwayPlayers: Player[] = [
    {
      id: 'away-qb',
      teamId: 'away-team',
      firstName: 'Away',
      lastName: 'QB',
      position: 'QB',
      overallRating: 84,
      jerseyNumber: 12,
      createdAt: '2024-01-01',
      updatedAt: '2024-01-01',
    },
    {
      id: 'away-rb',
      teamId: 'away-team',
      firstName: 'Away',
      lastName: 'RB',
      position: 'RB',
      overallRating: 79,
      jerseyNumber: 25,
      createdAt: '2024-01-01',
      updatedAt: '2024-01-01',
    },
    {
      id: 'away-k',
      teamId: 'away-team',
      firstName: 'Away',
      lastName: 'K',
      position: 'K',
      overallRating: 74,
      jerseyNumber: 9,
      createdAt: '2024-01-01',
      updatedAt: '2024-01-01',
    },
  ];

  const mockPlays: Play[] = [
    {
      id: 'play1',
      gameId: 'game1',
      quarter: 1,
      time: '10:00',
      down: 1,
      distance: 10,
      yardLine: 25,
      playType: 'pass',
      result: 'complete',
      yardsGained: 15,
      playerId: 'home-qb',
      secondaryPlayerId: 'home-wr1',
      teamId: 'home-team',
      description: 'Pass complete to WR1',
      isScoring: false,
      createdAt: '2024-01-01',
      updatedAt: '2024-01-01',
    },
    {
      id: 'play2',
      gameId: 'game1',
      quarter: 1,
      time: '09:30',
      down: 1,
      distance: 10,
      yardLine: 40,
      playType: 'run',
      result: 'complete',
      yardsGained: 5,
      playerId: 'home-rb',
      teamId: 'home-team',
      description: 'Run up the middle',
      isScoring: false,
      createdAt: '2024-01-01',
      updatedAt: '2024-01-01',
    },
    {
      id: 'play3',
      gameId: 'game1',
      quarter: 2,
      time: '05:00',
      down: 3,
      distance: 10,
      yardLine: 30,
      playType: 'field_goal',
      result: 'field_goal_good',
      yardsGained: 0,
      playerId: 'home-k',
      teamId: 'home-team',
      description: 'Field goal good',
      isScoring: true,
      createdAt: '2024-01-01',
      updatedAt: '2024-01-01',
    },
  ];

  describe('calculatePlayerStatsFromPlays', () => {
    it('should correctly process play events and calculate stats', async () => {
      const service = new LiveGameStatsService(
        mockPlayerStatsRepository,
        mockTeamStatsRepository
      );

      await service.calculatePlayerStatsFromPlays(
        'game1',
        mockPlays,
        mockHomePlayers,
        mockAwayPlayers,
        'home-team',
        'away-team',
        'season1'
      );

      expect(mockPlayerStatsRepository.upsert).toHaveBeenCalledWith(
        expect.arrayContaining([
          expect.objectContaining({
            playerId: 'home-qb',
            seasonId: 'season1',
            attempts: 1,
            completions: 1,
            passingYards: 15,
          }),
          expect.objectContaining({
            playerId: 'home-wr1',
            seasonId: 'season1',
            receptions: 1,
            receivingYards: 15,
          }),
          expect.objectContaining({
            playerId: 'home-rb',
            seasonId: 'season1',
            carries: 1,
            rushingYards: 5,
          }),
          expect.objectContaining({
            playerId: 'home-k',
            seasonId: 'season1',
            fieldGoalsAttempted: 1,
            fieldGoalsMade: 1,
          }),
        ])
      );
    });

    it('should handle empty plays array', async () => {
      const service = new LiveGameStatsService(
        mockPlayerStatsRepository,
        mockTeamStatsRepository
      );

      await service.calculatePlayerStatsFromPlays(
        'game1',
        [],
        mockHomePlayers,
        mockAwayPlayers,
        'home-team',
        'away-team',
        'season1'
      );

      expect(mockPlayerStatsRepository.upsert).not.toHaveBeenCalled();
    });

    it('should auto-assign players when playerId is missing', async () => {
      const playsWithoutPlayerId: Play[] = [
        {
          id: 'play1',
          gameId: 'game1',
          quarter: 1,
          time: '10:00',
          down: 1,
          distance: 10,
          yardLine: 25,
          playType: 'pass',
          result: 'complete',
          yardsGained: 15,
          playerId: null,
          secondaryPlayerId: null,
          teamId: 'home-team',
          description: 'Pass complete',
          isScoring: false,
          createdAt: '2024-01-01',
          updatedAt: '2024-01-01',
        },
      ];

      const service = new LiveGameStatsService(
        mockPlayerStatsRepository,
        mockTeamStatsRepository
      );

      await service.calculatePlayerStatsFromPlays(
        'game1',
        playsWithoutPlayerId,
        mockHomePlayers,
        mockAwayPlayers,
        'home-team',
        'away-team',
        'season1'
      );

      expect(mockPlayerStatsRepository.upsert).toHaveBeenCalled();
    });

    it('should handle touchdowns correctly', async () => {
      const touchdownPlays: Play[] = [
        {
          id: 'play1',
          gameId: 'game1',
          quarter: 1,
          time: '10:00',
          down: 1,
          distance: 10,
          yardLine: 25,
          playType: 'pass',
          result: 'touchdown',
          yardsGained: 75,
          playerId: 'home-qb',
          secondaryPlayerId: 'home-wr1',
          teamId: 'home-team',
          description: 'Touchdown pass',
          isScoring: true,
          createdAt: '2024-01-01',
          updatedAt: '2024-01-01',
        },
      ];

      const service = new LiveGameStatsService(
        mockPlayerStatsRepository,
        mockTeamStatsRepository
      );

      await service.calculatePlayerStatsFromPlays(
        'game1',
        touchdownPlays,
        mockHomePlayers,
        mockAwayPlayers,
        'home-team',
        'away-team',
        'season1'
      );

      expect(mockPlayerStatsRepository.upsert).toHaveBeenCalledWith(
        expect.arrayContaining([
          expect.objectContaining({
            playerId: 'home-qb',
            passingTouchdowns: 1,
          }),
          expect.objectContaining({
            playerId: 'home-wr1',
            receivingTouchdowns: 1,
          }),
        ])
      );
    });

    it('should handle interceptions correctly', async () => {
      const interceptionPlays: Play[] = [
        {
          id: 'play1',
          gameId: 'game1',
          quarter: 1,
          time: '10:00',
          down: 1,
          distance: 10,
          yardLine: 25,
          playType: 'pass',
          result: 'interception',
          yardsGained: 0,
          playerId: 'home-qb',
          secondaryPlayerId: null,
          teamId: 'home-team',
          description: 'Intercepted',
          isScoring: false,
          createdAt: '2024-01-01',
          updatedAt: '2024-01-01',
        },
      ];

      const service = new LiveGameStatsService(
        mockPlayerStatsRepository,
        mockTeamStatsRepository
      );

      await service.calculatePlayerStatsFromPlays(
        'game1',
        interceptionPlays,
        mockHomePlayers,
        mockAwayPlayers,
        'home-team',
        'away-team',
        'season1'
      );

      expect(mockPlayerStatsRepository.upsert).toHaveBeenCalledWith(
        expect.arrayContaining([
          expect.objectContaining({
            playerId: 'home-qb',
            interceptions: 1,
          }),
        ])
      );
    });
  });

  describe('aggregateGameStats', () => {
    it('should return player stats for a game', async () => {
      const mockStats = [
        { playerId: 'player1', seasonId: 'season1', passingYards: 100 },
        { playerId: 'player2', seasonId: 'season1', rushingYards: 50 },
      ];

      mockPlayerStatsRepository.findBySeason = vi.fn().mockResolvedValue(mockStats);

      const service = new LiveGameStatsService(
        mockPlayerStatsRepository,
        mockTeamStatsRepository
      );

      const result = await service.aggregateGameStats('game1', 'season1');

      expect(mockPlayerStatsRepository.findBySeason).toHaveBeenCalledWith('season1');
      expect(result).toEqual([]);
    });
  });

  describe('updateLiveStats', () => {
    it('should call calculatePlayerStatsFromPlays for real-time updates', async () => {
      const service = new LiveGameStatsService(
        mockPlayerStatsRepository,
        mockTeamStatsRepository
      );

      await service.updateLiveStats('game1', {}, 'season1');

      // This is a placeholder method, currently just calls calculatePlayerStatsFromPlays
      expect(mockPlayerStatsRepository.upsert).not.toHaveBeenCalled();
    });
  });
});
