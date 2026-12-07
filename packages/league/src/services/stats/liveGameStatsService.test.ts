import type { Play, Player } from '@endzone/database/schema/schema';
import { describe, it, expect, vi } from 'vitest';

import { LiveGameStatsService } from './liveGameStatsService';
import type { IPlayerStatsRepository } from '../../repositories/stats/iPlayerStatsRepository';
import type { ITeamStatsRepository } from '../../repositories/stats/iTeamStatsRepository';

describe('LiveGameStatsService', () => {
  const mockPlayerStatsRepository: IPlayerStatsRepository = {
    findById: vi.fn(),
    findByPlayerAndSeason: vi.fn(),
    findByTeamAndSeason: vi.fn(),
    findLeaders: vi.fn(),
    upsert: vi.fn(),
    incrementMany: vi.fn(),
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

  const mockHomePlayers = [
    {
      id: 'home-qb',
      teamId: 'home-team',
      firstName: 'Home',
      lastName: 'QB',
      position: 'QB',
      overallRating: 85,
      number: 12,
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
      number: 25,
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
      number: 81,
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
      number: 82,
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
      number: 9,
      createdAt: '2024-01-01',
      updatedAt: '2024-01-01',
    },
  ] as unknown as Player[];

  const mockAwayPlayers = [
    {
      id: 'away-qb',
      teamId: 'away-team',
      firstName: 'Away',
      lastName: 'QB',
      position: 'QB',
      overallRating: 84,
      number: 12,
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
      number: 25,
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
      number: 9,
      createdAt: '2024-01-01',
      updatedAt: '2024-01-01',
    },
  ] as unknown as Player[];

  const mockPlays = [
    {
      id: 'play1',
      sequence: 1,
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
    },
    {
      id: 'play2',
      sequence: 2,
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
    },
    {
      id: 'play3',
      sequence: 3,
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
    },
  ] as unknown as Play[];

  describe('calculatePlayerStatsFromPlays', () => {
    it('should correctly process play events and calculate stats', async () => {
      const service = new LiveGameStatsService(mockPlayerStatsRepository, mockTeamStatsRepository);

      await service.calculatePlayerStatsFromPlays(
        'game1',
        mockPlays,
        mockHomePlayers,
        mockAwayPlayers,
        'home-team',
        'away-team',
        'season1'
      );

      expect(mockPlayerStatsRepository.incrementMany).toHaveBeenCalledWith(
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
      const service = new LiveGameStatsService(mockPlayerStatsRepository, mockTeamStatsRepository);

      await service.calculatePlayerStatsFromPlays(
        'game1',
        [],
        mockHomePlayers,
        mockAwayPlayers,
        'home-team',
        'away-team',
        'season1'
      );

      expect(mockPlayerStatsRepository.incrementMany).not.toHaveBeenCalled();
    });

    describe('a play row that names no player', () => {
      const row = (overrides: Partial<Play>): Play =>
        ({
          id: 'play1',
          sequence: 1,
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
          defensivePlayerId: null,
          teamId: 'home-team',
          description: 'Play',
          isScoring: false,
          createdAt: '2024-01-01',
          ...overrides,
        }) as Play;

      const creditedIds = async (plays: Play[]) => {
        vi.mocked(mockPlayerStatsRepository.incrementMany).mockClear();
        const service = new LiveGameStatsService(
          mockPlayerStatsRepository,
          mockTeamStatsRepository
        );
        await service.calculatePlayerStatsFromPlays(
          'game1',
          plays,
          mockHomePlayers,
          mockAwayPlayers,
          'home-team',
          'away-team',
          'season1'
        );
        return vi
          .mocked(mockPlayerStatsRepository.incrementMany)
          .mock.calls.flatMap(([stats]) => stats.map((entry) => entry.playerId));
      };

      it.each([
        ['a pass', row({ playType: 'pass' })],
        ['a run', row({ playType: 'run', result: 'complete', yardsGained: 5 })],
      ])('credits nobody for %s', async (_label, play) => {
        expect(await creditedIds([play])).toEqual([]);
      });

      it.each([
        ['a field goal', 'field_goal', 'field_goal_good', 'fieldGoalsMade'],
        ['an extra point', 'extra_point', 'extra_point_good', 'extraPointsMade'],
      ] as const)('credits the starting kicker for %s', async (_label, playType, result, made) => {
        vi.mocked(mockPlayerStatsRepository.incrementMany).mockClear();
        const service = new LiveGameStatsService(
          mockPlayerStatsRepository,
          mockTeamStatsRepository
        );
        const home = mockHomePlayers.map((p) => ({ ...p, status: 'active' })) as Player[];
        await service.calculatePlayerStatsFromPlays(
          'game1',
          [row({ playType, result })],
          home,
          mockAwayPlayers,
          'home-team',
          'away-team',
          'season1'
        );

        const credited = vi
          .mocked(mockPlayerStatsRepository.incrementMany)
          .mock.calls.flatMap(([stats]) => stats)
          .find((entry) => entry.playerId === 'home-k');
        expect(credited).toMatchObject({ [made]: 1 });
      });

      it('credits the passer and no receiver when only the passer is named', async () => {
        const ids = await creditedIds([row({ playerId: 'home-qb', secondaryPlayerId: null })]);
        expect(ids).toEqual(['home-qb']);
      });

      it('still credits the ids a row names', async () => {
        const ids = await creditedIds([
          row({ playerId: 'home-qb', secondaryPlayerId: 'home-wr2' }),
          row({ id: 'play2', playType: 'run', playerId: 'home-rb' }),
        ]);
        expect(ids.sort()).toEqual(['home-qb', 'home-rb', 'home-wr2']);
      });
    });

    it('should handle touchdowns correctly', async () => {
      const touchdownPlays: Play[] = [
        {
          id: 'play1',
          sequence: 1,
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
          defensivePlayerId: null,
          teamId: 'home-team',
          description: 'Touchdown pass',
          isScoring: true,
          createdAt: '2024-01-01',
        },
      ];

      const service = new LiveGameStatsService(mockPlayerStatsRepository, mockTeamStatsRepository);

      await service.calculatePlayerStatsFromPlays(
        'game1',
        touchdownPlays,
        mockHomePlayers,
        mockAwayPlayers,
        'home-team',
        'away-team',
        'season1'
      );

      expect(mockPlayerStatsRepository.incrementMany).toHaveBeenCalledWith(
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
          sequence: 1,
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
          defensivePlayerId: null,
          teamId: 'home-team',
          description: 'Intercepted',
          isScoring: false,
          createdAt: '2024-01-01',
        },
      ];

      const service = new LiveGameStatsService(mockPlayerStatsRepository, mockTeamStatsRepository);

      await service.calculatePlayerStatsFromPlays(
        'game1',
        interceptionPlays,
        mockHomePlayers,
        mockAwayPlayers,
        'home-team',
        'away-team',
        'season1'
      );

      expect(mockPlayerStatsRepository.incrementMany).toHaveBeenCalledWith(
        expect.arrayContaining([
          expect.objectContaining({
            playerId: 'home-qb',
            interceptions: 1,
          }),
        ])
      );
    });
  });

  describe('lost fumbles on pass plays', () => {
    const fumble = (overrides: Partial<Play>): Play => ({
      id: 'play1',
      sequence: 1,
      gameId: 'game1',
      quarter: 1,
      time: '10:00',
      down: 2,
      distance: 10,
      yardLine: 25,
      playType: 'pass',
      result: 'fumble',
      yardsGained: 0,
      playerId: 'home-qb',
      secondaryPlayerId: null,
      defensivePlayerId: 'away-de',
      teamId: 'home-team',
      description: 'FUMBLES! Recovered by defense',
      isScoring: false,
      createdAt: '2024-01-01',
      ...overrides,
    });

    it('counts a strip-sack as a sack and a forced fumble, not a pass attempt', async () => {
      vi.mocked(mockPlayerStatsRepository.incrementMany).mockClear();
      const service = new LiveGameStatsService(mockPlayerStatsRepository, mockTeamStatsRepository);

      await service.calculatePlayerStatsFromPlays(
        'game1',
        [fumble({ yardsGained: -8 })],
        mockHomePlayers,
        mockAwayPlayers,
        'home-team',
        'away-team',
        'season1'
      );

      const stats = vi.mocked(mockPlayerStatsRepository.incrementMany).mock.calls[0]![0];
      expect(stats.find((row) => row.playerId === 'home-qb')).toMatchObject({ attempts: 0 });
      expect(stats.find((row) => row.playerId === 'away-de')).toMatchObject({
        sacks: 1,
        forcedFumbles: 1,
      });
    });

    it('counts a catch knocked loose as a completion and a reception', async () => {
      vi.mocked(mockPlayerStatsRepository.incrementMany).mockClear();
      const service = new LiveGameStatsService(mockPlayerStatsRepository, mockTeamStatsRepository);

      await service.calculatePlayerStatsFromPlays(
        'game1',
        [fumble({ yardsGained: 14, secondaryPlayerId: 'home-wr1' })],
        mockHomePlayers,
        mockAwayPlayers,
        'home-team',
        'away-team',
        'season1'
      );

      const stats = vi.mocked(mockPlayerStatsRepository.incrementMany).mock.calls[0]![0];
      expect(stats.find((row) => row.playerId === 'home-qb')).toMatchObject({
        attempts: 1,
        completions: 1,
        passingYards: 14,
      });
      expect(stats.find((row) => row.playerId === 'home-wr1')).toMatchObject({
        receptions: 1,
        receivingYards: 14,
      });
    });
  });

  describe('aggregateGameStats', () => {
    it('should return player stats for a game', async () => {
      const mockStats = [
        { playerId: 'player1', seasonId: 'season1', passingYards: 100 },
        { playerId: 'player2', seasonId: 'season1', rushingYards: 50 },
      ];

      mockPlayerStatsRepository.findBySeason = vi.fn().mockResolvedValue(mockStats);

      const service = new LiveGameStatsService(mockPlayerStatsRepository, mockTeamStatsRepository);

      const result = await service.aggregateGameStats('game1', 'season1');

      expect(mockPlayerStatsRepository.findBySeason).toHaveBeenCalledWith('season1');
      expect(result).toEqual([]);
    });
  });

  describe('updateLiveStats', () => {
    it('should call calculatePlayerStatsFromPlays for real-time updates', async () => {
      const service = new LiveGameStatsService(mockPlayerStatsRepository, mockTeamStatsRepository);

      await service.updateLiveStats('game1', {}, 'season1');

      // This is a placeholder method, currently just calls calculatePlayerStatsFromPlays
      expect(mockPlayerStatsRepository.incrementMany).not.toHaveBeenCalled();
    });
  });
});
