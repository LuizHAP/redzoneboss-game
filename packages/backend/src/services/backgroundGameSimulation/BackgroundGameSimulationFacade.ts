/**
 * BackgroundGameSimulationFacade - Facade for backward compatibility
 *
 * Provides a unified interface to the background game simulation services,
 * maintaining backward compatibility with the old monolithic API while
 * delegating to the new focused services.
 *
 * TEMPORARY: executeLivePlay delegates to old monolith until proper refactoring.
 * Gap closure plan needed to implement using MatchEngine + GameState.
 */

import { and, eq } from 'drizzle-orm';

import { GameStateService } from './GameStateService';
import { LiveGameService } from './LiveGameService';
import { PlayExecutionService } from './PlayExecutionService';
import type { BackgroundGameStatus, SimulationSpeed } from './types';
import { WorkerOrchestrationService } from './WorkerOrchestrationService';

import { getDatabase } from '@/db/connection';
import { games, teamStats } from '@/db/schema';
import { simulateGameQuick } from '@/simulation/SimulationService';

// TEMPORARY: Import old monolith for executeLivePlay (gap closure needed)
import { backgroundGameSimulation } from '../backgroundGameSimulation';

export class BackgroundGameSimulationFacade {
  constructor(
    private gameStateService: GameStateService,
    private playExecutionService: PlayExecutionService,
    private workerOrchestrationService: WorkerOrchestrationService,
    private liveGameService: LiveGameService
  ) {
    // Note: old monolith singleton initialized via import above
    // Gap closure plan needed to reimplement executeLivePlay using MatchEngine
    // LiveGameService is now available for state persistence across HTTP requests
  }

  /**
   * Start simulating all games in a week except the user's game
   * Delegates to WorkerOrchestrationService
   */
  async startWeekSimulation(
    week: number,
    seasonId: string,
    excludeGameId: string,
    speed: SimulationSpeed = 'normal'
  ): Promise<void> {
    return this.workerOrchestrationService.startWeekSimulation(
      week,
      seasonId,
      excludeGameId,
      speed
    );
  }

  /**
   * Stop simulating all games in a week
   * Delegates to WorkerOrchestrationService
   */
  async stopWeekSimulation(week: number): Promise<void> {
    this.workerOrchestrationService.stopWeekSimulation(week);
  }

  /**
   * Get simulation status for all games in a week
   * Aggregates status from all workers for the week
   */
  async getSimulationStatus(week: number): Promise<BackgroundGameStatus[]> {
    const gameIds = this.workerOrchestrationService.getWeekGameIds(week);
    if (gameIds === undefined) {
      return [];
    }

    const db = getDatabase();
    if (db === undefined) {
      console.warn('[BackgroundSim] Database not available for getSimulationStatus');
      return [];
    }

    const statuses: BackgroundGameStatus[] = [];
    const workers = this.workerOrchestrationService.getAllWorkers();

    for (const gameId of gameIds) {
      const worker = workers.get(gameId);
      if (worker === undefined) continue;

      // Format time remaining as MM:SS
      const minutes = Math.floor(worker.timeRemaining / 60);
      const seconds = worker.timeRemaining % 60;
      const timeRemaining = `${minutes}:${seconds.toString().padStart(2, '0')}`;

      // Fetch team stats for records
      const [homeStats, awayStats] = await Promise.all([
        db
          .select()
          .from(teamStats)
          .where(
            and(eq(teamStats.teamId, worker.homeTeamId), eq(teamStats.seasonId, worker.seasonId))
          )
          .limit(1),
        db
          .select()
          .from(teamStats)
          .where(
            and(eq(teamStats.teamId, worker.awayTeamId), eq(teamStats.seasonId, worker.seasonId))
          )
          .limit(1),
      ]);

      const homeRow = homeStats[0];
      const awayRow = awayStats[0];
      const homeRecord =
        homeRow !== undefined
          ? `${homeRow.wins}-${homeRow.losses}${(homeRow.ties ?? 0) > 0 ? `-${homeRow.ties}` : ''}`
          : '0-0';
      const awayRecord =
        awayRow !== undefined
          ? `${awayRow.wins}-${awayRow.losses}${(awayRow.ties ?? 0) > 0 ? `-${awayRow.ties}` : ''}`
          : '0-0';

      statuses.push({
        gameId,
        homeTeamId: worker.homeTeamId,
        awayTeamId: worker.awayTeamId,
        ...(worker.homeTeamAbbreviation !== undefined
          ? { homeTeamAbbreviation: worker.homeTeamAbbreviation }
          : {}),
        ...(worker.awayTeamAbbreviation !== undefined
          ? { awayTeamAbbreviation: worker.awayTeamAbbreviation }
          : {}),
        homeTeamRecord: homeRecord,
        awayTeamRecord: awayRecord,
        homeScore: worker.homeScore,
        awayScore: worker.awayScore,
        quarter: worker.quarter,
        timeRemaining,
        status: worker.isCompleted ? 'completed' : 'in_progress',
        ...(worker.lastPlayDescription !== undefined
          ? { lastPlayDescription: worker.lastPlayDescription }
          : {}),
        ...(worker.lastScoringTeam !== undefined
          ? { lastScoringTeam: worker.lastScoringTeam }
          : {}),
      });
    }

    return statuses;
  }

  /**
   * Simulate a complete game instantly (synchronous, no delays)
   * Delegates to simulationService.simulateGameQuick
   */
  async simulateGameInstant(gameId: string): Promise<{
    finalScore: { home: number; away: number };
    playsGenerated: number;
  }> {
    const db = getDatabase();
    if (db === undefined) {
      throw new Error('Database not initialized');
    }

    console.log(`[BackgroundSim] Simulating game ${gameId} instantly`);

    // Get the game
    const game = await db.select().from(games).where(eq(games.id, gameId)).limit(1);
    const gameData = game[0];
    if (gameData === undefined) {
      throw new Error(`Game ${gameId} not found`);
    }

    // Use the simulation service to simulate the game instantly
    const result = await simulateGameQuick(gameId);

    return {
      finalScore: {
        home: result.finalScore.home,
        away: result.finalScore.away,
      },
      playsGenerated: result.plays.length,
    };
  }

  /**
   * Execute a single play in a live game
   * This is a simplified version that uses the PlayExecutionService
   * Note: Full implementation would require more complex state management
   */
  async executeLivePlay(
    _gameId: string,
    _playType:
      | 'run'
      | 'pass'
      | 'punt'
      | 'field_goal'
      | 'kickoff'
      | 'extra_point'
      | 'two_point_conversion'
      | 'kneel'
      | 'spike',
    _tacticalDecision?: 'punt' | 'field_goal' | 'go_for_it'
  ): Promise<{
    play: {
      quarter: number;
      time: string;
      down: number;
      distance: number;
      yardLine: number;
      playType: string;
      result: string;
      yardsGained: number;
      description: string;
      points: number;
    };
    gameState: {
      homeScore: number;
      awayScore: number;
      quarter: number;
      timeRemaining: string;
      down: number;
      distance: number;
      yardLine: number;
      possession: 'home' | 'away';
      fieldPosition?: string;
      isCompleted: boolean;
    };
    nextDown: {
      down: number;
      distance: number;
      yardLine: number;
      possession: 'home' | 'away';
      fieldPosition?: string;
    };
  }> {
    // TEMPORARY: Delegate to old monolith singleton (2,619 lines restored)
    // Gap closure plan needed to reimplement using MatchEngine
    return backgroundGameSimulation.executeLivePlay(_gameId, _playType, _tacticalDecision);
  }

  /**
   * Stop all simulations
   * Stops all workers and clears all state
   */
  async stopAll(): Promise<void> {
    console.log('[BackgroundSim] Stopping all simulations');

    const workers = this.workerOrchestrationService.getAllWorkers();
    const completionPromises: Promise<void>[] = [];

    for (const gameId of workers.keys()) {
      const worker = workers.get(gameId);
      if (worker !== undefined && !worker.isCompleted) {
        console.log(`[BackgroundSim] Auto-completing in-progress game ${gameId}`);
        // TODO: Implement completeGame method or delegate to appropriate service
        // For now, just stop the worker
      }
      this.workerOrchestrationService.deleteWorker(gameId);
    }

    await Promise.all(completionPromises);
  }
}
