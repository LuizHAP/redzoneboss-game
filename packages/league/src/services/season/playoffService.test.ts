import { describe, it, expect, beforeEach, vi } from 'vitest';

import { PlayoffService } from './playoffService';
import { mockSeason, createMockTeam, createMockTeams } from './testFixtures';
import type { IGameRepository } from '../../repositories/game/iGameRepository';
import type { ISeasonRepository, TeamWithStats } from '../../repositories/season/iSeasonRepository';

describe('PlayoffService', () => {
  let gameRepo: IGameRepository;
  let seasonRepo: ISeasonRepository;
  let service: PlayoffService;

  beforeEach(() => {
    gameRepo = {
      createMany: vi.fn(),
    } as unknown as IGameRepository;

    seasonRepo = {
      findById: vi.fn(),
      findTeamsWithStats: vi.fn(),
      updateStatus: vi.fn(),
    } as unknown as ISeasonRepository;

    service = new PlayoffService(gameRepo, seasonRepo);
  });

  describe('calculatePlayoffSeeding', () => {
    it('should correctly identify division winners', async () => {
      const seasonId = 'season-1';
      const mockTeams: TeamWithStats[] = [
        createMockTeam({
          teamId: 'pit',
          teamName: 'Pittsburgh',
          teamCity: 'Pittsburgh',
          abbreviation: 'PIT',
          conference: 'AFC',
          division: 'North',
          wins: 11,
          losses: 5,
          pointsFor: 350,
          pointsAgainst: 300,
        }),
        createMockTeam({
          teamId: 'bal',
          teamName: 'Baltimore',
          teamCity: 'Baltimore',
          abbreviation: 'BAL',
          conference: 'AFC',
          division: 'North',
          wins: 9,
          losses: 7,
          pointsFor: 340,
          pointsAgainst: 310,
        }),
        createMockTeam({
          teamId: 'buf',
          teamName: 'Buffalo',
          teamCity: 'Buffalo',
          abbreviation: 'BUF',
          conference: 'AFC',
          division: 'East',
          wins: 10,
          losses: 6,
          pointsFor: 400,
          pointsAgainst: 320,
        }),
      ];

      vi.mocked(seasonRepo.findTeamsWithStats).mockResolvedValue(mockTeams);

      const result = await service.calculatePlayoffSeeding(seasonId);

      expect(result.seasonId).toBe(seasonId);
      expect(result.afc.divisionWinners[0]?.teamId).toBe('pit');
    });

    it('should correctly identify wild card teams', async () => {
      const seasonId = 'season-1';
      const mockTeams: TeamWithStats[] = [
        // Division winners
        createMockTeam({
          teamId: 'afc1',
          conference: 'AFC',
          division: 'North',
          wins: 12,
          losses: 4,
        }),
        createMockTeam({
          teamId: 'afc2',
          conference: 'AFC',
          division: 'East',
          wins: 11,
          losses: 5,
        }),
        createMockTeam({
          teamId: 'afc3',
          conference: 'AFC',
          division: 'South',
          wins: 10,
          losses: 6,
        }),
        createMockTeam({ teamId: 'afc4', conference: 'AFC', division: 'West', wins: 9, losses: 7 }),
        // Wild card candidates
        createMockTeam({
          teamId: 'afc5',
          conference: 'AFC',
          division: 'North',
          wins: 8,
          losses: 8,
        }),
        createMockTeam({ teamId: 'afc6', conference: 'AFC', division: 'East', wins: 7, losses: 9 }),
        createMockTeam({
          teamId: 'afc7',
          conference: 'AFC',
          division: 'South',
          wins: 6,
          losses: 10,
        }),
      ];

      vi.mocked(seasonRepo.findTeamsWithStats).mockResolvedValue(mockTeams);

      const result = await service.calculatePlayoffSeeding(seasonId);

      expect(result.afc.wildCards).toHaveLength(3);
      expect(result.afc.wildCards[0]?.teamId).toBe('afc5');
    });

    it('should return teams seeded 1-7 per conference', async () => {
      const seasonId = 'season-1';
      vi.mocked(seasonRepo.findTeamsWithStats).mockResolvedValue(createMockTeams());

      const result = await service.calculatePlayoffSeeding(seasonId);

      expect(result.afc.seeding).toHaveLength(7);
      expect(result.afc.seeding[0]?.seed).toBe(1);
      expect(result.afc.seeding[6]?.seed).toBe(7);
    });
  });

  describe('generatePlayoffBracket', () => {
    it('should create correct Wild Card matchups', async () => {
      const seasonId = 'season-1';
      vi.mocked(seasonRepo.findById).mockResolvedValue(mockSeason);
      vi.mocked(seasonRepo.findTeamsWithStats).mockResolvedValue(createMockTeams());

      await service.generatePlayoffBracket(seasonId);

      expect(gameRepo.createMany).toHaveBeenCalledWith(
        expect.arrayContaining([
          expect.objectContaining({
            week: 18,
            status: 'scheduled',
          }),
        ])
      );
    });

    it('should generate 6 playoff games in database', async () => {
      const seasonId = 'season-1';
      vi.mocked(seasonRepo.findById).mockResolvedValue(mockSeason);
      vi.mocked(seasonRepo.findTeamsWithStats).mockResolvedValue(createMockTeams());

      const result = await service.generatePlayoffBracket(seasonId);

      expect(gameRepo.createMany).toHaveBeenCalled();
      expect(result.playoffGamesGenerated).toBe(6);
    });

    it('should return bracket structure with seeding', async () => {
      const seasonId = 'season-1';
      vi.mocked(seasonRepo.findById).mockResolvedValue(mockSeason);
      vi.mocked(seasonRepo.findTeamsWithStats).mockResolvedValue(createMockTeams());

      const result = await service.generatePlayoffBracket(seasonId);

      expect(result).toHaveProperty('playoffGamesGenerated');
      expect(result).toHaveProperty('afcSeeding');
      expect(result).toHaveProperty('nfcSeeding');
      expect(result.afcSeeding).toHaveLength(7);
      expect(result.nfcSeeding).toHaveLength(7);
    });

    it('should throw NotFoundError if season does not exist', async () => {
      const seasonId = 'non-existent-season';
      vi.mocked(seasonRepo.findById).mockResolvedValue(null);

      await expect(service.generatePlayoffBracket(seasonId)).rejects.toThrow(
        `Season with ID '${seasonId}' not found`
      );
    });

    it('should throw BadRequestError if season not in valid state', async () => {
      const seasonId = 'season-1';
      const invalidSeason = { ...mockSeason, status: 'upcoming' as const };
      vi.mocked(seasonRepo.findById).mockResolvedValue(invalidSeason);

      await expect(service.generatePlayoffBracket(seasonId)).rejects.toThrow(
        'Season must be in regular or playoffs status to generate bracket'
      );
    });
  });
});
