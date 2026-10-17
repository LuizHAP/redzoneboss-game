import type { Season, NewSeason, TeamStats } from '@endzone/database/schema/seasons';

/**
 * Repository interface for Season entity.
 * Abstracts database operations, enabling testing without a real database.
 */
export interface ISeasonRepository {
  /**
   * Find a season by ID.
   * @param id - Season ID
   * @returns Season or null if not found
   */
  findById(id: string): Promise<Season | null>;

  /**
   * Find a season by year.
   * @param year - Season year (e.g., 2024)
   * @returns Season or null if not found
   */
  findByYear(year: number): Promise<Season | null>;

  /**
   * Create a new season.
   * @param season - Season data
   * @returns Created season with ID
   */
  create(season: NewSeason): Promise<Season>;

  /**
   * Update current week for a season.
   * @param seasonId - Season ID
   * @param week - Current week number
   */
  updateCurrentWeek(seasonId: string, week: number): Promise<void>;

  /**
   * Update season status and current week.
   * Used when transitioning from regular season to playoffs.
   * @param seasonId - Season ID
   * @param status - New status ('regular', 'playoffs', etc.)
   * @param week - Current week number
   */
  updateStatus(seasonId: string, status: Season['status'], week: number): Promise<void>;

  /**
   * Find team stats for a specific season.
   * @param seasonId - Season ID
   * @returns Array of team stats for the season
   */
  findTeamStatsBySeason(seasonId: string): Promise<TeamStats[]>;

  /**
   * Find team stats for a specific team and season.
   * @param teamId - Team ID
   * @param seasonId - Season ID
   * @returns Team stats or null if not found
   */
  findTeamStats(teamId: string, seasonId: string): Promise<TeamStats | null>;

  /**
   * Find all teams with their stats for a specific season.
   * Used for playoff seeding and standings calculations.
   * @param seasonId - Season ID
   * @returns Array of teams with their stats
   */
  findTeamsWithStats(seasonId: string): Promise<TeamWithStats[]>;
}

/**
 * Team data with stats for a season
 * Used for playoff seeding and standings calculations
 *
 * Note: Uses aliases (teamId, teamName) to match database query results
 */
export interface TeamWithStats {
  teamId: string;
  teamName: string;
  teamCity: string;
  abbreviation: string;
  conference: 'AFC' | 'NFC';
  division: 'North' | 'South' | 'East' | 'West';
  primaryColor: string;
  secondaryColor: string;
  logoUrl: string | null;
  stadiumId: string;
  wins: number | null;
  losses: number | null;
  ties: number | null;
  pointsFor: number | null;
  pointsAgainst: number | null;
}
