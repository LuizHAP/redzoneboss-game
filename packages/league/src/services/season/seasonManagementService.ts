import type { Game } from '@endzone/database/schema/games';
import type { TeamStats } from '@endzone/database/schema/seasons';

import type { IGameRepository } from '../../repositories/game/iGameRepository';
import type { ISeasonRepository } from '../../repositories/season/iSeasonRepository';
import type { ITeamRepository } from '../../repositories/team/iTeamRepository';

/**
 * SeasonManagementService - Business logic for season lifecycle management
 *
 * Handles week advancement, season reset, and team stats initialization.
 * This service was extracted from scheduleController to separate HTTP concerns
 * from business logic.
 */
export class SeasonManagementService {
  /**
   * @param gameRepo - Game repository for game operations
   * @param teamRepo - Team repository for fetching teams
   * @param seasonRepo - Season repository for season operations
   */
  constructor(
    private readonly gameRepo: IGameRepository,
    private readonly teamRepo: ITeamRepository,
    private readonly seasonRepo: ISeasonRepository
  ) {}

  /**
   * Advance season to next week
   * @param seasonId - Season ID
   * @param currentWeek - Current week number
   * @param completeGamesFn - Function to complete in-progress games
   * @returns Updated season info with new week number
   */
  async advanceWeek(
    seasonId: string,
    currentWeek: number,
    completeGamesFn: (games: Game[]) => Promise<void>
  ): Promise<{
    previousWeek: number;
    currentWeek: number;
    seasonId: string;
    completedGames: number;
  }> {
    // Complete any in-progress games from the current week
    const inProgressGames = await this.gameRepo.findByWeek(currentWeek, seasonId);

    const gamesInProgress = inProgressGames.filter((game) => game.status === 'in_progress');

    // Complete games using provided function (handles background simulation & stats)
    if (gamesInProgress.length > 0) {
      await completeGamesFn(gamesInProgress);
    }

    const nextWeek = currentWeek + 1;

    // Update season week
    await this.seasonRepo.updateCurrentWeek(seasonId, nextWeek);

    return {
      previousWeek: currentWeek,
      currentWeek: nextWeek,
      seasonId,
      completedGames: gamesInProgress.length,
    };
  }

  /**
   * Reset season (development only)
   * @param seasonId - Season ID
   * @param seasonYear - Season year (for schedule regeneration)
   * @param deleteGamesFn - Function to delete games from database
   * @param insertTeamStatsFn - Function to insert team stats
   * @param regenerateScheduleFn - Function to regenerate schedule
   * @returns Reset season info with games generated count
   */
  async resetSeason(
    seasonId: string,
    seasonYear: number,
    deleteGamesFn: (seasonId: string) => Promise<void>,
    insertTeamStatsFn: (stats: TeamStats[]) => Promise<void>,
    regenerateScheduleFn: (
      seasonId: string,
      seasonYear: number
    ) => Promise<{ gamesGenerated: number; teamsScheduled: number }>
  ): Promise<{ seasonId: string; gamesGenerated: number; teamsScheduled: number }> {
    // Delete all games for this season (via provided function for cascade handling)
    await deleteGamesFn(seasonId);

    // Initialize fresh team stats
    await this.initializeTeamStats(seasonId, insertTeamStatsFn);

    // Regenerate schedule using provided function
    const scheduleResult = await regenerateScheduleFn(seasonId, seasonYear);

    // Reset season week to 1
    await this.seasonRepo.updateCurrentWeek(seasonId, 1);

    return {
      seasonId,
      gamesGenerated: scheduleResult.gamesGenerated,
      teamsScheduled: scheduleResult.teamsScheduled,
    };
  }

  /**
   * Initialize team stats for a season
   * @param seasonId - Season ID
   * @param insertTeamStatsFn - Function to insert team stats into database
   * @returns Array of created team stats
   */
  async initializeTeamStats(
    seasonId: string,
    insertTeamStatsFn: (stats: TeamStats[]) => Promise<void>
  ): Promise<TeamStats[]> {
    const allTeams = await this.teamRepo.findAll();

    // Create fresh team stats for all teams
    const freshTeamStats: TeamStats[] = allTeams.map((team) => ({
      teamId: team.id,
      seasonId,
      wins: 0,
      losses: 0,
      ties: 0,
      pointsFor: 0,
      pointsAgainst: 0,
      divisionRank: null,
      conferenceRank: null,
      playoffSeed: null,
      playoffFinish: null,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    }));

    // Insert team stats via provided function
    await insertTeamStatsFn(freshTeamStats);

    return freshTeamStats;
  }
}
