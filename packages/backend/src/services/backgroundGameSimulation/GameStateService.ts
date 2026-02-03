/**
 * Game State Service - Manages game state for background simulations
 */

import type { PlayResult, BackgroundGameWorker } from './types';

import type { IGameRepository } from '@/repositories/game/IGameRepository';

export interface GameState {
  gameId: string;
  quarter: number;
  timeRemaining: number;
  homeScore: number;
  awayScore: number;
  possession: 'home' | 'away';
  down: number;
  distance: number;
  yardLine: number;
  isCompleted: boolean;
}

export class GameStateService {
  constructor(private gameRepo: IGameRepository) {}

  async createGameState(gameId: string): Promise<GameState> {
    const game = await this.gameRepo.findById(gameId);
    if (!game) throw new Error(`Game ${gameId} not found`);
    return {
      gameId: game.id,
      quarter: game.quarter || 1,
      timeRemaining: 900,
      homeScore: game.homeScore || 0,
      awayScore: game.awayScore || 0,
      possession: Math.random() < 0.5 ? 'home' : 'away',
      down: 1,
      distance: 10,
      yardLine: 20,
      isCompleted: game.status === 'completed',
    };
  }

  updateGameState(state: GameState, playResult: PlayResult): GameState {
    const newState = { ...state };
    if (playResult.points > 0) {
      if (state.possession === 'home') newState.homeScore += playResult.points;
      else newState.awayScore += playResult.points;
    }
    if (playResult.yards >= state.distance) {
      newState.down = 1;
      newState.distance = 10;
    } else if (!this.isScoringPlay(playResult.result)) {
      newState.down++;
      newState.distance = Math.max(1, state.distance - playResult.yards);
    }
    newState.timeRemaining -= playResult.timeElapsed;
    if (newState.timeRemaining <= 0 && newState.quarter < 4) {
      newState.quarter++;
      newState.timeRemaining = 900;
    }
    this.updatePossession(newState, playResult, state);
    return newState;
  }

  async getGameState(gameId: string): Promise<GameState | null> {
    const game = await this.gameRepo.findById(gameId);
    if (!game) return null;
    return {
      gameId: game.id,
      quarter: game.quarter || 1,
      timeRemaining: this.parseTimeToSeconds(game.timeRemaining || '15:00'),
      homeScore: game.homeScore || 0,
      awayScore: game.awayScore || 0,
      possession: 'home',
      down: 1,
      distance: 10,
      yardLine: 20,
      isCompleted: game.status === 'completed',
    };
  }

  isGameComplete(state: GameState): boolean {
    if (state.quarter >= 4 && state.timeRemaining <= 0) return true;
    if (state.quarter > 4 && state.timeRemaining <= 0 && state.homeScore !== state.awayScore)
      return true;
    return false;
  }

  workerToGameState(worker: BackgroundGameWorker): GameState {
    return {
      gameId: worker.gameId,
      quarter: worker.quarter,
      timeRemaining: worker.timeRemaining,
      homeScore: worker.homeScore,
      awayScore: worker.awayScore,
      possession: worker.possession,
      down: worker.down,
      distance: worker.distance,
      yardLine: worker.yardLine,
      isCompleted: worker.isCompleted,
    };
  }

  updateWorkerFromState(worker: BackgroundGameWorker, state: GameState): void {
    Object.assign(worker, {
      quarter: state.quarter,
      timeRemaining: state.timeRemaining,
      homeScore: state.homeScore,
      awayScore: state.awayScore,
      possession: state.possession,
      down: state.down,
      distance: state.distance,
      yardLine: state.yardLine,
      isCompleted: state.isCompleted,
    });
  }

  private isScoringPlay(result: string): boolean {
    return result === 'touchdown' || result === 'field_goal';
  }

  private updatePossession(state: GameState, playResult: PlayResult, oldState: GameState): void {
    const turnoverPlays = ['turnover', 'interception', 'fumble', 'punt'];
    if (turnoverPlays.includes(playResult.result) || this.isScoringPlay(playResult.result)) {
      state.possession = oldState.possession === 'home' ? 'away' : 'home';
      state.down = 1;
      state.distance = 10;
      state.yardLine = this.isScoringPlay(playResult.result) ? 35 : 20;
    }
  }

  private parseTimeToSeconds(timeStr: string): number {
    const parts = timeStr.split(':').map(Number);
    const minutes = parts[0] ?? 0;
    const seconds = parts[1] ?? 0;
    return minutes * 60 + seconds;
  }
}
