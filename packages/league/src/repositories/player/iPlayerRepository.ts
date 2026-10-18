import type { Player } from '@endzone/database/schema/players';

/**
 * Repository interface for Player entity.
 * Abstracts database operations, enabling testing without a real database.
 */
export interface IPlayerRepository {
  /**
   * Find a player by ID.
   * @param id - Player ID
   * @returns Player or null if not found
   */
  findById(id: string): Promise<Player | null>;

  /**
   * Find all players on a team.
   * @param teamId - Team ID
   * @returns Array of players on the team
   */
  findByTeam(teamId: string): Promise<Player[]>;

  /**
   * Find all players.
   * @returns Array of all players
   */
  findAll(): Promise<Player[]>;

  /**
   * Update player overall rating.
   * @param id - Player ID
   * @param ovr - New overall rating (1-100)
   */
  updateOvr(id: string, ovr: number): Promise<void>;

  /**
   * Find players by team ID (alias for findByTeam).
   * @param teamId - Team ID
   * @returns Array of players on the team
   */
  findByTeamId(teamId: string): Promise<Player[]>;

  /**
   * Find players by team ID and status.
   * @param teamId - Team ID
   * @param status - Player status (active, inactive, injured_reserve, practice_squad)
   * @returns Array of players matching criteria
   */
  findByTeamIdAndStatus(teamId: string, status: string): Promise<Player[]>;

  /**
   * Find players by team ID ordered by salary (descending).
   * @param teamId - Team ID
   * @returns Array of players ordered by salary
   */
  findByTeamIdOrderBySalary(teamId: string): Promise<Player[]>;

  /**
   * Find free agents (players with no team or free_agent status).
   * @param position - Optional position filter
   * @returns Array of free agents
   */
  findFreeAgents(position?: string): Promise<Player[]>;

  /**
   * Count players by team ID and status, excluding a specific player.
   * @param teamId - Team ID
   * @param status - Player status
   * @param excludePlayerId - Player ID to exclude from count
   * @returns Count of players matching criteria
   */
  countByTeamIdAndStatusExcluding(
    teamId: string,
    status: string,
    excludePlayerId: string
  ): Promise<number>;

  /**
   * Update player by ID.
   * @param id - Player ID
   * @param data - Partial player data to update
   * @returns Updated player
   */
  update(id: string, data: Partial<Player>): Promise<Player>;

  /**
   * Update all players on a team.
   * @param teamId - Team ID
   * @param data - Partial player data to update
   * @returns Number of players updated
   */
  updateByTeamId(teamId: string, data: Partial<Player>): Promise<number>;
}
