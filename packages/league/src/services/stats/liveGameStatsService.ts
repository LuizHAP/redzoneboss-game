import type { NewPlayerStats } from '@endzone/database/schema/playerStats';
import type { Play, Player } from '@endzone/database/schema/schema';

import {
  initializePlayerStats,
  isPassPlayType,
  startingKicker,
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
   * @param homeTeamId - Home team ID, to tell which team a kick row belongs to
   * @param seasonId - Season ID
   */
  async calculatePlayerStatsFromPlays(
    _gameId: string,
    allPlays: Play[],
    homePlayers: Player[],
    awayPlayers: Player[],
    homeTeamId: string,
    _awayTeamId: string,
    seasonId: string
  ): Promise<void> {
    const playerStatsMap = new Map<string, Omit<NewPlayerStats, 'seasonId'>>();

    for (const play of allPlays) {
      // An accepted penalty replaces the play; nobody gains a stat from it.
      if (play.result === 'penalty') continue;

      // Kick rows can be written without the kicker's id; the team's starting kicker took them.
      const kicker =
        play.playType === 'extra_point' || play.playType === 'field_goal'
          ? startingKicker(play.teamId === homeTeamId ? homePlayers : awayPlayers)
          : null;
      const primaryId = play.playerId ?? kicker;
      if (primaryId != null) {
        updatePlayerStatsFromPlay(playerStatsMap, primaryId, play);
      }

      if (isPassPlayType(play.playType) && play.secondaryPlayerId != null) {
        updateReceiverStatsFromPlay(playerStatsMap, play.secondaryPlayerId, play);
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
