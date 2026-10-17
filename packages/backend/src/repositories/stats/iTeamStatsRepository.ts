import type { TeamStats, NewTeamStats } from '@endzone/database/schema/seasons';

/**
 * Repository interface for TeamStats entity.
 * Abstracts database operations for team statistics, enabling testing without a real database.
 */
export interface ITeamStatsRepository {
  /**
   * Find team stats by team and season.
   * @param teamId - Team ID
   * @param seasonId - Season ID
   * @returns TeamStats or null if not found
   */
  findByTeamAndSeason(teamId: string, seasonId: string): Promise<TeamStats | null>;

  /**
   * Find all team stats for a season.
   * @param seasonId - Season ID
   * @returns Array of team stats
   */
  findBySeason(seasonId: string): Promise<TeamStats[]>;

  /**
   * Find team stats by team (all seasons).
   * @param teamId - Team ID
   * @returns Array of team stats ordered by season (most recent first)
   */
  findByTeam(teamId: string): Promise<TeamStats[]>;

  /**
   * Create or update team stats (upsert).
   * @param stats - Array of team stats to upsert
   */
  upsert(stats: NewTeamStats[]): Promise<void>;

  /**
   * Get league rankings with team information.
   * @param seasonId - Season ID
   * @returns Array of team stats ordered by record
   */
  getLeagueRankings(seasonId: string): Promise<TeamStats[]>;

  /**
   * Get division/conference standings.
   * @param seasonId - Season ID
   * @param conference - Conference (AFC/NFC)
   * @param division - Division (North/South/East/West)
   * @returns Array of team stats for the division
   */
  getDivisionStandings(
    seasonId: string,
    conference: 'AFC' | 'NFC',
    division: 'North' | 'South' | 'East' | 'West'
  ): Promise<TeamStats[]>;

  /**
   * Delete team stats for a season.
   * @param seasonId - Season ID
   */
  deleteBySeason(seasonId: string): Promise<void>;
}
