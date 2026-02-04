import type { PlayerStats, NewPlayerStats } from '@/db/schema/playerStats';

/**
 * Repository interface for PlayerStats entity.
 * Abstracts database operations for player statistics, enabling testing without a real database.
 */
export interface IPlayerStatsRepository {
  /**
   * Find player stats by composite key.
   * @param playerId - Player ID
   * @param seasonId - Season ID
   * @returns PlayerStats or null if not found
   */
  findById(playerId: string, seasonId: string): Promise<PlayerStats | null>;

  /**
   * Find all stats for a player in a specific season.
   * @param playerId - Player ID
   * @param seasonId - Season ID
   * @returns PlayerStats or null if not found
   */
  findByPlayerAndSeason(playerId: string, seasonId: string): Promise<PlayerStats | null>;

  /**
   * Find all stats for players on a team in a specific season.
   * @param teamId - Team ID
   * @param seasonId - Season ID
   * @returns Array of player stats for the team
   */
  findByTeamAndSeason(teamId: string, seasonId: string): Promise<PlayerStats[]>;

  /**
   * Find season leaders for a specific stat category.
   * @param seasonId - Season ID
   * @param statType - Stat category (passingYards, rushingYards, receivingYards, etc.)
   * @param limit - Maximum number of results
   * @returns Array of player stats ordered by the specified stat
   */
  findLeaders(seasonId: string, statType: string, limit: number): Promise<PlayerStats[]>;

  /**
   * Create or update player stats (upsert).
   * @param stats - Array of player stats to upsert
   */
  upsert(stats: NewPlayerStats[]): Promise<void>;

  /**
   * Bulk insert player stats.
   * @param stats - Array of player stats to insert
   */
  createMany(stats: NewPlayerStats[]): Promise<void>;

  /**
   * Find all player stats for a season.
   * @param seasonId - Season ID
   * @returns Array of all player stats for the season
   */
  findBySeason(seasonId: string): Promise<PlayerStats[]>;

  /**
   * Delete player stats for a season.
   * @param seasonId - Season ID
   */
  deleteBySeason(seasonId: string): Promise<void>;
}
