import type { TeamStats } from '@endzone/database/schema/seasons';
import { describe, it, expect } from 'vitest';

import { TeamStatsService } from './teamStatsService';
import type { ITeamStatsRepository } from '../../repositories/stats/iTeamStatsRepository';

describe('TeamStatsService', () => {
  const mockTeamStats: TeamStats[] = [
    {
      teamId: 'team1',
      seasonId: 'season1',
      wins: 10,
      losses: 2,
      ties: 0,
      pointsFor: 350,
      pointsAgainst: 200,
      divisionRank: 1,
      conferenceRank: 1,
      playoffSeed: null,
      playoffFinish: null,
      createdAt: '2024-01-01',
      updatedAt: '2024-01-01',
    },
    {
      teamId: 'team2',
      seasonId: 'season1',
      wins: 9,
      losses: 3,
      ties: 0,
      pointsFor: 400,
      pointsAgainst: 250,
      divisionRank: 2,
      conferenceRank: 2,
      playoffSeed: null,
      playoffFinish: null,
      createdAt: '2024-01-01',
      updatedAt: '2024-01-01',
    },
    {
      teamId: 'team3',
      seasonId: 'season1',
      wins: 8,
      losses: 4,
      ties: 0,
      pointsFor: 300,
      pointsAgainst: 280,
      divisionRank: 3,
      conferenceRank: 3,
      playoffSeed: null,
      playoffFinish: null,
      createdAt: '2024-01-01',
      updatedAt: '2024-01-01',
    },
  ];

  describe('getLeagueRankings', () => {
    it('should return teams sorted by win percentage by default', async () => {
      const mockRepo: ITeamStatsRepository = {
        findBySeason: async () => mockTeamStats,
        findByTeamAndSeason: async () => null,
        findByTeam: async () => [],
        upsert: async () => {},
        getLeagueRankings: async () => mockTeamStats,
        getDivisionStandings: async () => mockTeamStats,
        deleteBySeason: async () => {},
      };

      const service = new TeamStatsService(mockRepo);
      const rankings = await service.getLeagueRankings('season1');

      expect(rankings).toHaveLength(3);
      expect(rankings[0]?.teamId).toBe('team1');
      expect(rankings[1]?.teamId).toBe('team2');
      expect(rankings[2]?.teamId).toBe('team3');
    });

    it('should return teams sorted by pointsFor when statType is provided', async () => {
      const mockRepo: ITeamStatsRepository = {
        findBySeason: async () => mockTeamStats,
        findByTeamAndSeason: async () => null,
        findByTeam: async () => [],
        upsert: async () => {},
        getLeagueRankings: async () => mockTeamStats,
        getDivisionStandings: async () => mockTeamStats,
        deleteBySeason: async () => {},
      };

      const service = new TeamStatsService(mockRepo);
      const rankings = await service.getLeagueRankings('season1', 'pointsFor');

      expect(rankings).toHaveLength(3);
      expect(rankings[0]?.teamId).toBe('team2');
      expect(rankings[1]?.teamId).toBe('team1');
      expect(rankings[2]?.teamId).toBe('team3');
    });

    it('should return teams sorted by pointsAgainst (ascending)', async () => {
      const mockRepo: ITeamStatsRepository = {
        findBySeason: async () => mockTeamStats,
        findByTeamAndSeason: async () => null,
        findByTeam: async () => [],
        upsert: async () => {},
        getLeagueRankings: async () => mockTeamStats,
        getDivisionStandings: async () => mockTeamStats,
        deleteBySeason: async () => {},
      };

      const service = new TeamStatsService(mockRepo);
      const rankings = await service.getLeagueRankings('season1', 'pointsAgainst');

      expect(rankings).toHaveLength(3);
      expect(rankings[0]?.teamId).toBe('team1');
      expect(rankings[1]?.teamId).toBe('team2');
      expect(rankings[2]?.teamId).toBe('team3');
    });
  });

  describe('calculateStatRankings', () => {
    it('should handle empty array', () => {
      const mockRepo: ITeamStatsRepository = {
        findBySeason: async () => [],
        findByTeamAndSeason: async () => null,
        findByTeam: async () => [],
        upsert: async () => {},
        getLeagueRankings: async () => [],
        getDivisionStandings: async () => [],
        deleteBySeason: async () => {},
      };

      const service = new TeamStatsService(mockRepo);
      const rankings = service.calculateStatRankings([]);

      expect(rankings).toHaveLength(0);
    });

    it('should sort by point differential when statType is pointDifferential', () => {
      const mockRepo: ITeamStatsRepository = {
        findBySeason: async () => mockTeamStats,
        findByTeamAndSeason: async () => null,
        findByTeam: async () => [],
        upsert: async () => {},
        getLeagueRankings: async () => mockTeamStats,
        getDivisionStandings: async () => mockTeamStats,
        deleteBySeason: async () => {},
      };

      const service = new TeamStatsService(mockRepo);
      const rankings = service.calculateStatRankings(mockTeamStats, 'pointDifferential');

      // team1: +150 (350-200), team2: +150 (400-250), team3: +20 (300-280)
      // team1 and team2 are tied on point differential, sorted by win percentage
      expect(rankings).toHaveLength(3);
      expect(rankings[0]?.teamId).toBe('team1');
      expect(rankings[1]?.teamId).toBe('team2');
      expect(rankings[2]?.teamId).toBe('team3');
    });

    // A tie counted as a loss: NE at 4-1-1 showed 66.7% and ranked with the 4-2 teams.
    it('counts a tie as half a win', () => {
      const withTie: TeamStats = {
        ...mockTeamStats[0]!,
        teamId: 'tied',
        wins: 4,
        losses: 1,
        ties: 1,
        pointsFor: 100,
        pointsAgainst: 100,
      };
      const twoLosses: TeamStats = {
        ...mockTeamStats[1]!,
        teamId: 'two-losses',
        wins: 4,
        losses: 2,
        ties: 0,
        pointsFor: 200,
        pointsAgainst: 100,
      };
      const service = new TeamStatsService({} as ITeamStatsRepository);

      const rankings = service.calculateStatRankings([twoLosses, withTie]);

      expect(rankings.map((team) => team.teamId)).toEqual(['tied', 'two-losses']);
    });

    it('should use point differential as tiebreaker when win percentages are equal', () => {
      const tiedStats: TeamStats[] = [
        {
          ...mockTeamStats[0]!,
          teamId: 'team1',
          wins: 10,
          losses: 2,
          pointsFor: 350,
          pointsAgainst: 200,
        },
        {
          ...mockTeamStats[1]!,
          teamId: 'team2',
          wins: 10,
          losses: 2,
          pointsFor: 380,
          pointsAgainst: 200,
        },
      ];

      const mockRepo: ITeamStatsRepository = {
        findBySeason: async () => mockTeamStats,
        findByTeamAndSeason: async () => null,
        findByTeam: async () => [],
        upsert: async () => {},
        getLeagueRankings: async () => mockTeamStats,
        getDivisionStandings: async () => mockTeamStats,
        deleteBySeason: async () => {},
      };

      const service = new TeamStatsService(mockRepo);
      const rankings = service.calculateStatRankings(tiedStats);

      // Both teams have 10-2 record, team2 has +180 vs team1's +150
      expect(rankings[0]?.teamId).toBe('team2');
      expect(rankings[1]?.teamId).toBe('team1');
    });
  });

  it('ranks teams level on record and point differential the same whatever order they are read in', () => {
    const level = (teamId: string, pointsFor: number, pointsAgainst: number): TeamStats => ({
      ...mockTeamStats[0]!,
      teamId,
      wins: 1,
      losses: 0,
      pointsFor,
      pointsAgainst,
    });
    const browns = level('team-cle', 28, 21);
    const bears = level('team-chi', 20, 13);
    const giants = level('team-nyg', 20, 13);
    const service = new TeamStatsService({} as ITeamStatsRepository);

    const ranked = [
      service.calculateStatRankings([browns, bears, giants]),
      service.calculateStatRankings([giants, bears, browns]),
      service.calculateStatRankings([bears, giants, browns]),
    ].map((order) => order.map((team) => team.teamId));

    expect(ranked).toEqual([
      ['team-cle', 'team-chi', 'team-nyg'],
      ['team-cle', 'team-chi', 'team-nyg'],
      ['team-cle', 'team-chi', 'team-nyg'],
    ]);
  });
});
