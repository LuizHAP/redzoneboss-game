import type { NewPlayerStats } from '@endzone/database/schema/playerStats';
import type { Play, Player } from '@endzone/database/schema/schema';

import {
  autoAssignPlayer,
  getPlayerByPosition,
  getPlayersByPosition,
  initializePlayerStats,
  isPassPlayType,
  startingSpecialists,
  updatePlayerStatsFromPlay,
  updateReceiverStatsFromPlay,
} from './statsCalculators';
import { updateDefenderStatsFromPlay } from './updateDefenderStatsFromPlay';
import type { IPlayerStatsRepository } from '../../repositories/stats/iPlayerStatsRepository';
import type { ITeamStatsRepository } from '../../repositories/stats/iTeamStatsRepository';

/**
 * Service for calculating and managing live game statistics
 *
 * Handles real-time stat tracking during games, including player stats
 * aggregation from play events. This business logic was extracted from
 * scheduleController to follow SOLID principles.
 */
export class LiveGameStatsService {
  constructor(
    private readonly playerStatsRepository: IPlayerStatsRepository,
    // teamStatsRepository reserved for future use when team stats aggregation is added
    _teamStatsRepository: ITeamStatsRepository
  ) {}

  /**
   * Calculate and save player statistics from play events
   * @param gameId - Game ID
   * @param allPlays - All plays from the game
   * @param homePlayers - Players on home team
   * @param awayPlayers - Players on away team
   * @param homeTeamId - Home team ID
   * @param awayTeamId - Away team ID
   * @param seasonId - Season ID
   */
  async calculatePlayerStatsFromPlays(
    _gameId: string,
    allPlays: Play[],
    homePlayers: Player[],
    awayPlayers: Player[],
    homeTeamId: string,
    awayTeamId: string,
    seasonId: string
  ): Promise<void> {
    // Build player assignments for auto-assignment
    const assignments = {
      homeQB: getPlayerByPosition(homeTeamId, 'QB', homeTeamId, homePlayers, awayPlayers),
      homeRB1: getPlayerByPosition(homeTeamId, 'RB', homeTeamId, homePlayers, awayPlayers),
      homeWRs: getPlayersByPosition(homeTeamId, 'WR', homeTeamId, homePlayers, awayPlayers),
      homeK: getPlayerByPosition(homeTeamId, 'K', homeTeamId, homePlayers, awayPlayers),
      awayQB: getPlayerByPosition(awayTeamId, 'QB', homeTeamId, homePlayers, awayPlayers),
      awayRB1: getPlayerByPosition(awayTeamId, 'RB', homeTeamId, homePlayers, awayPlayers),
      awayWRs: getPlayersByPosition(awayTeamId, 'WR', homeTeamId, homePlayers, awayPlayers),
      awayK: getPlayerByPosition(awayTeamId, 'K', homeTeamId, homePlayers, awayPlayers),
    };

    const playerStatsMap = new Map<string, Omit<NewPlayerStats, 'seasonId'>>();

    for (const play of allPlays) {
      // An accepted penalty replaces the play; nobody gains a stat from it.
      if (play.result === 'penalty') continue;

      const { primaryPlayer, secondaryPlayer } = autoAssignPlayer(
        play,
        homeTeamId,
        awayTeamId,
        assignments
      );

      if (primaryPlayer != null) {
        updatePlayerStatsFromPlay(playerStatsMap, primaryPlayer, play);
      }

      if (isPassPlayType(play.playType) && secondaryPlayer != null) {
        updateReceiverStatsFromPlay(playerStatsMap, secondaryPlayer, play);
      } else if (isPassPlayType(play.playType) && play.secondaryPlayerId != null) {
        updateReceiverStatsFromPlay(playerStatsMap, play.secondaryPlayerId as string, play);
      }

      if (play.defensivePlayerId != null) {
        updateDefenderStatsFromPlay(playerStatsMap, play.defensivePlayerId, play);
      }
    }

    // The kicker and the punter dress for every game, whether they kick in it or not
    for (const specialist of [
      ...startingSpecialists(homePlayers),
      ...startingSpecialists(awayPlayers),
    ]) {
      if (!playerStatsMap.has(specialist)) {
        playerStatsMap.set(specialist, initializePlayerStats(specialist));
      }
    }

    // Convert Map to array and add seasonId
    const statsArray = Array.from(playerStatsMap.values()).map((stats) => ({
      ...stats,
      seasonId,
    }));

    if (statsArray.length > 0) {
      // Increment (not replace): these are single-game deltas that must be
      // added onto the player's season totals so stats accumulate week by week.
      await this.playerStatsRepository.incrementMany(statsArray as NewPlayerStats[]);
    }
  }

  /**
   * Aggregate game stats for a completed game
   * @param gameId - Game ID
   * @param seasonId - Season ID
   * @returns Aggregated player stats
   */
  async aggregateGameStats(gameId: string, seasonId: string) {
    const allPlayerStats = await this.playerStatsRepository.findBySeason(seasonId);
    return allPlayerStats.filter((stat) => stat.playerId === gameId);
  }

  /**
   * Update live stats in real-time as plays occur
   * @param gameId - Game ID
   * @param _playResult - Play result data
   * @param seasonId - Season ID
   */
  async updateLiveStats(gameId: string, _playResult: unknown, seasonId: string): Promise<void> {
    // This is a placeholder for real-time updates
    // Currently, live stats are calculated when all plays are saved
    // This method can be extended for incremental updates in the future
    await this.calculatePlayerStatsFromPlays(gameId, [], [], [], '', '', seasonId);
  }
}
