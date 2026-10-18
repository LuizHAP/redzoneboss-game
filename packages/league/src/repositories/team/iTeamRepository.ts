import type { Team } from '@endzone/database/schema/teams';

export type Conference = 'AFC' | 'NFC';
export type Division = 'North' | 'South' | 'East' | 'West';

/**
 * Repository interface for Team entity.
 * Abstracts database operations, enabling testing without a real database.
 */
export interface ITeamRepository {
  /**
   * Find a team by ID.
   * @param id - Team ID
   * @returns Team or null if not found
   */
  findById(id: string): Promise<Team | null>;

  /**
   * Find all teams.
   * @returns Array of all teams
   */
  findAll(): Promise<Team[]>;

  /**
   * Find teams by conference and division.
   * @param conference - Conference (AFC or NFC)
   * @param division - Division (North, South, East, West)
   * @returns Array of teams in the division
   */
  findByDivision(conference: Conference, division: Division): Promise<Team[]>;

  /**
   * Find all teams in a conference.
   * @param conference - Conference (AFC or NFC)
   * @returns Array of teams in the conference
   */
  findByConference(conference: Conference): Promise<Team[]>;
}
