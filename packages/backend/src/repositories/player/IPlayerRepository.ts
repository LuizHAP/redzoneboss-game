import type { Player } from '@/db/schema/players';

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
}
