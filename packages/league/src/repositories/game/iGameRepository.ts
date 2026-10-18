import type { Game, NewGame } from '@endzone/database/schema/games';
import type { Database } from '@endzone/database/types';

export type GameStatus = 'scheduled' | 'in_progress' | 'completed' | 'postponed';

export type Transaction = Parameters<Parameters<Database['transaction']>[0]>[0];

/**
 * Repository interface for Game entity.
 * Abstracts database operations, enabling testing without a real database.
 */
export interface IGameRepository {
  /**
   * Find a game by ID.
   * @param id - Game ID
   * @returns Game or null if not found
   */
  findById(id: string): Promise<Game | null>;

  /**
   * Find all games for a specific week in a season.
   * @param week - Week number (1-18)
   * @param seasonId - Season ID
   * @returns Array of games
   */
  findByWeek(week: number, seasonId: string): Promise<Game[]>;

  /**
   * Create a new game.
   * @param game - Game data
   * @returns Created game with ID
   */
  create(game: NewGame): Promise<Game>;

  /**
   * Create multiple games in a single transaction.
   * @param games - Array of game data
   */
  createMany(games: NewGame[]): Promise<void>;

  /**
   * Update game score.
   * @param id - Game ID
   * @param homeScore - Home team score
   * @param awayScore - Away team score
   */
  updateScore(id: string, homeScore: number, awayScore: number): Promise<void>;

  /**
   * Update game status.
   * @param id - Game ID
   * @param status - New status
   */
  updateStatus(id: string, status: GameStatus): Promise<void>;

  /**
   * Execute operations in a transaction.
   * @param callback - Transaction callback
   * @returns Result from callback
   */
  transaction<T>(callback: (tx: Transaction) => Promise<T>): Promise<T>;

  /**
   * Find completed games between two teams in a season.
   * Used for head-to-head tiebreaker calculations.
   * @param teamId1 - First team ID
   * @param teamId2 - Second team ID
   * @param seasonId - Season ID
   * @returns Array of completed games between the two teams
   */
  findHeadToHeadGames(teamId1: string, teamId2: string, seasonId: string): Promise<Game[]>;
}
