/**
 * Live Game Service - Manages game state across HTTP requests
 *
 * Purpose: Enable executeLivePlay to work without the old monolith by
 * managing game state across API calls. Game state persists in memory
 * between play-by-play calls during live gameplay.
 */

import { createWorkerFromGame } from './liveGameWorkerFactory';
import type { BackgroundGameWorker } from './types';

import { games } from '@/db/schema/schema';
import type { IGameRepository } from '@/repositories/game/iGameRepository';

interface LiveGameState {
  worker: BackgroundGameWorker;
  game: typeof games.$inferSelect;
  lastUpdated: Date;
}

/**
 * Manages live game state persistence across HTTP requests
 *
 * Live games are stored in memory and accessed by gameId. This allows
 * the API to maintain game state between play-by-play calls without
 * relying on the old monolithic backgroundGameSimulation.
 */
export class LiveGameService {
  private liveGames: Map<string, LiveGameState> = new Map();

  constructor(private gameRepository: IGameRepository) {}

  /**
   * Get existing live game state or undefined
   * @param gameId - Game ID
   * @returns Live game state or undefined if not found
   */
  getState(gameId: string): LiveGameState | undefined {
    return this.liveGames.get(gameId);
  }

  /**
   * Initialize live game state from database
   * @param gameId - Game ID
   * @returns Live game state
   * @throws Error if game not found in database
   */
  async initializeGame(gameId: string): Promise<LiveGameState> {
    const game = await this.gameRepository.findById(gameId);
    if (!game) {
      throw new Error(`Game ${gameId} not found`);
    }

    // Diagnostic: a brand-new in-memory worker always resets playCount/down/
    // distance/yardLine to fresh-game defaults (see createWorkerFromGame). If
    // the DB row already shows progress, this is a state discontinuity —
    // whatever plays produced that score/quarter before this moment will
    // never be recovered unless they're already in the `plays` table. This
    // is the exact signature behind a game whose play-by-play log has a gap
    // starting mid-game (see sim-data-integrity-findings memory).
    const hasExistingProgress =
      game.status === 'in_progress' ||
      (game.quarter ?? 0) > 1 ||
      game.homeScore > 0 ||
      game.awayScore > 0;
    if (hasExistingProgress) {
      console.warn(
        `[LiveGameService] initializeGame(${gameId}): creating a FRESH worker (playCount=0, ` +
          `down=1, distance=10, yardLine=20) for a game whose DB row already shows progress ` +
          `(status=${game.status}, quarter=${game.quarter}, timeRemaining=${game.timeRemaining}, ` +
          `score=${game.homeScore}-${game.awayScore}). If this game's "plays" table doesn't ` +
          `already have rows accounting for that score, they will be permanently lost from here on.`
      );
    }

    const worker = createWorkerFromGame(game);
    const liveState: LiveGameState = {
      worker,
      game,
      lastUpdated: new Date(),
    };

    this.liveGames.set(gameId, liveState);
    return liveState;
  }

  /**
   * Update live game state with new worker data
   * @param gameId - Game ID
   * @param worker - Updated background game worker
   * @throws Error if game not found in live games
   */
  updateState(gameId: string, worker: BackgroundGameWorker): void {
    const existing = this.liveGames.get(gameId);
    if (!existing) {
      throw new Error(`Game ${gameId} not found in live games`);
    }

    this.liveGames.set(gameId, {
      ...existing,
      worker,
      lastUpdated: new Date(),
    });
  }

  /**
   * Clean up completed game from memory
   * @param gameId - Game ID
   */
  cleanup(gameId: string): void {
    this.liveGames.delete(gameId);
  }

  /**
   * Get all active live games
   * @returns Map of game ID to live game state
   */
  getAllGames(): Map<string, LiveGameState> {
    return this.liveGames;
  }
}
