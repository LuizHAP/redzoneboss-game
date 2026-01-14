/**
 * Background Game Simulation Service
 *
 * Manages parallel simulation of all non-user games in a week.
 * Games progress play-by-play at a slower pace than real-time.
 */

import { eq, and } from 'drizzle-orm';
import { getDatabase } from '../db/connection';
import { games, teamStats, teams } from '../db/schema';

interface BackgroundGameWorker {
  gameId: string;
  intervalId: NodeJS.Timeout;
  homeTeamId: string;
  awayTeamId: string;
  seasonId: string;
  week: number;
  homeScore: number;
  awayScore: number;
  quarter: number;
  timeRemaining: number; // seconds remaining in quarter
  isCompleted: boolean;
  playCount: number;
  lastUpdate: Date;
  lastPlayDescription?: string;
  lastScoringTeam?: 'home' | 'away';
  lastScoringTimestamp?: Date;
}

interface BackgroundGameStatus {
  gameId: string;
  homeTeamId: string;
  awayTeamId: string;
  homeScore: number;
  awayScore: number;
  quarter: number;
  timeRemaining: string;
  status: 'in_progress' | 'completed';
  lastPlayDescription?: string;
  lastScoringTeam?: 'home' | 'away';
}

export type SimulationSpeed = 'fast' | 'normal' | 'slow';

/**
 * Background Game Simulation Service
 * Singleton service that manages all background game workers
 */
class BackgroundGameSimulationService {
  private workers: Map<string, BackgroundGameWorker> = new Map();
  private weekSimulations: Map<number, Set<string>> = new Map();

  /**
   * Start simulating all games in a week except the user's game
   * Games progress slower than real-time (e.g., 1 play every 2-3 seconds)
   */
  async startWeekSimulation(
    week: number,
    seasonId: string,
    excludeGameId: string,
    simulationSpeed: SimulationSpeed = 'normal'
  ): Promise<void> {
    console.log(`[BackgroundSim] Starting week ${week} simulation (excluding game ${excludeGameId})`);

    const db = getDatabase();
    if (!db) {
      throw new Error('Database not initialized');
    }

    // Get all scheduled games for this week (excluding user's game)
    const weekGames = await db
      .select()
      .from(games)
      .where(
        and(
          eq(games.seasonId, seasonId),
          eq(games.week, week),
          eq(games.status, 'scheduled')
        )
      );

    const gamesToSimulate = weekGames.filter(g => g.id !== excludeGameId);

    if (gamesToSimulate.length === 0) {
      console.log(`[BackgroundSim] No games to simulate for week ${week} (all ${weekGames.length} games are either completed or excluded)`);
      return;
    }

    console.log(`[BackgroundSim] Found ${gamesToSimulate.length} games to simulate out of ${weekGames.length} total games`);
    console.log(`[BackgroundSim] User's game (excluded): ${excludeGameId}`);

    // Initialize week tracking
    if (!this.weekSimulations.has(week)) {
      this.weekSimulations.set(week, new Set());
    }

    // Start a worker for each game
    for (const game of gamesToSimulate) {
      try {
        await this.startGameSimulation(game.id, game.homeTeamId, game.awayTeamId, game.seasonId, week, simulationSpeed);
        this.weekSimulations.get(week)?.add(game.id);
      } catch (error) {
        console.error(`[BackgroundSim] Failed to start simulation for game ${game.id}:`, error);
      }
    }
  }

  /**
   * Start simulation for a single game
   */
  private async startGameSimulation(
    gameId: string,
    homeTeamId: string,
    awayTeamId: string,
    seasonId: string,
    week: number,
    simulationSpeed: SimulationSpeed
  ): Promise<void> {
    // Check if already running
    if (this.workers.has(gameId)) {
      console.log(`[BackgroundSim] Game ${gameId} already simulating`);
      return;
    }

    console.log(`[BackgroundSim] Starting simulation for game ${gameId}`);

    try {
      // Determine play interval based on speed
      const playInterval = this.getPlayInterval(simulationSpeed);

      // Update game status to in_progress
      const db = getDatabase();
      if (db) {
        await db
          .update(games)
          .set({
            status: 'in_progress',
            quarter: 1,
            timeRemaining: '15:00',
            updatedAt: new Date().toISOString(),
          })
          .where(eq(games.id, gameId));
      }

      // Create worker with initial game state
      const worker: BackgroundGameWorker = {
        gameId,
        intervalId: null as any, // Will be set below
        homeTeamId,
        awayTeamId,
        seasonId,
        week,
        homeScore: 0,
        awayScore: 0,
        quarter: 1,
        timeRemaining: 900, // 15 minutes in seconds
        isCompleted: false,
        playCount: 0,
        lastUpdate: new Date(),
      };

      // Start interval for play execution
      const intervalId = setInterval(async () => {
        await this.executeBackgroundPlay(gameId);
      }, playInterval);

      worker.intervalId = intervalId;
      this.workers.set(gameId, worker);

      // Calculate estimated completion time
      const estimatedPlays = 103; // 3600s / 35s avg per play
      const estimatedSeconds = Math.round((estimatedPlays * playInterval) / 1000);
      const estimatedMinutes = (estimatedSeconds / 60).toFixed(1);
      const homeTeamAbbr = await this.getTeamAbbreviation(homeTeamId);
      const awayTeamAbbr = await this.getTeamAbbreviation(awayTeamId);
      console.log(`[BackgroundSim] Worker started: ${awayTeamAbbr} @ ${homeTeamAbbr} (${playInterval}ms/play, est: ${estimatedMinutes}min)`);
    } catch (error) {
      console.error(`[BackgroundSim] Error starting game ${gameId}:`, error);
      throw error;
    }
  }

  /**
   * Get team abbreviation for logging
   */
  private async getTeamAbbreviation(teamId: string): Promise<string> {
    try {
      const db = getDatabase();
      if (!db) return teamId.substring(5, 8).toUpperCase();

      const result = await db
        .select({ abbreviation: teams.abbreviation })
        .from(teams)
        .where(eq(teams.id, teamId))
        .limit(1);

      return result[0]?.abbreviation || teamId.substring(5, 8).toUpperCase();
    } catch {
      return teamId.substring(5, 8).toUpperCase();
    }
  }

  /**
   * Execute a single play for a background game
   *
   * Performance calculation (normal speed):
   * - 1 play every 0.6 seconds
   * - Each play advances 28-42 seconds of game time (avg 35s)
   * - Full game: 3600 seconds / 35s per play = ~103 plays
   * - Real time: 103 plays × 0.6s = ~62 seconds = 1 minute
   *
   * This ensures background games finish right around when user's game ends,
   * giving a realistic "all games finishing around the same time" feeling.
   */
  private async executeBackgroundPlay(gameId: string): Promise<void> {
    const worker = this.workers.get(gameId);
    if (!worker) {
      console.warn(`[BackgroundSim] Worker not found for game ${gameId}`);
      return;
    }

    if (worker.isCompleted) {
      return;
    }

    try {
      // Check if game is over (4th quarter, time expired)
      if (worker.quarter >= 4 && worker.timeRemaining <= 0) {
        await this.completeGame(gameId);
        return;
      }

      // Advance time by 28-42 seconds per play (balanced pace)
      // This ensures background games finish around same time as user's game
      const timeToAdvance = Math.floor(Math.random() * 15) + 28; // 28-42 seconds
      worker.timeRemaining -= timeToAdvance;

      // Check if quarter ended
      if (worker.timeRemaining <= 0 && worker.quarter < 4) {
        worker.quarter++;
        worker.timeRemaining = 900; // 15 minutes in new quarter
      }

      // Realistic scoring: NFL average is ~45 points combined per game
      // With ~103 plays total, we need ~6-7 scores total
      // That's about 6.5% chance per play, balanced between teams
      const scoringRoll = Math.random();
      if (scoringRoll < 0.065) { // 6.5% chance of scoring per play
        const scoringTeam = Math.random() < 0.5 ? 'home' : 'away';
        const points = Math.random() < 0.65 ? 7 : 3; // 65% TD, 35% FG

        if (scoringTeam === 'home') {
          worker.homeScore += points;
          worker.lastScoringTeam = 'home';
        } else {
          worker.awayScore += points;
          worker.lastScoringTeam = 'away';
        }

        worker.lastScoringTimestamp = new Date();
        worker.lastPlayDescription = `${scoringTeam === 'home' ? 'Home' : 'Away'} scores ${points} points`;
      }

      worker.playCount++;
      worker.lastUpdate = new Date();

      // Update database every 5 plays or when scoring (more frequent due to faster pace)
      if (worker.playCount % 5 === 0 || worker.lastScoringTeam) {
        await this.updateGameInDatabase(gameId);
        worker.lastScoringTeam = undefined; // Clear after updating
      }
    } catch (error) {
      console.error(`[BackgroundSim] Error executing play for game ${gameId}:`, error);
    }
  }

  /**
   * Update game state in database
   */
  private async updateGameInDatabase(gameId: string): Promise<void> {
    const worker = this.workers.get(gameId);
    if (!worker) return;

    const db = getDatabase();
    if (!db) return;

    // Format time remaining as MM:SS
    const minutes = Math.floor(worker.timeRemaining / 60);
    const seconds = worker.timeRemaining % 60;
    const timeRemaining = `${minutes}:${seconds.toString().padStart(2, '0')}`;

    try {
      await db
        .update(games)
        .set({
          homeScore: worker.homeScore,
          awayScore: worker.awayScore,
          quarter: worker.quarter,
          timeRemaining,
          updatedAt: new Date().toISOString(),
        })
        .where(eq(games.id, gameId));
    } catch (error) {
      console.error(`[BackgroundSim] Error updating game ${gameId}:`, error);
    }
  }

  /**
   * Complete a game and cleanup worker
   */
  private async completeGame(gameId: string): Promise<void> {
    const worker = this.workers.get(gameId);
    if (!worker) return;

    console.log(`[BackgroundSim] Completing game ${gameId}`);

    worker.isCompleted = true;

    const db = getDatabase();
    if (!db) {
      this.stopGameSimulation(gameId);
      return;
    }

    // Ensure minimum scoring - add field goals if needed to avoid 0-0 games
    let { homeScore, awayScore } = worker;
    if (homeScore === 0 && awayScore === 0) {
      // Both teams score at least a field goal
      homeScore = 3;
      awayScore = 3;
    } else if (homeScore === 0) {
      // Home team scores at least a field goal
      homeScore = 3;
    } else if (awayScore === 0) {
      // Away team scores at least a field goal
      awayScore = 3;
    }

    const { homeTeamId, awayTeamId, seasonId } = worker;

    try {
      // Update game to completed
      await db
        .update(games)
        .set({
          status: 'completed',
          homeScore,
          awayScore,
          quarter: 4,
          timeRemaining: '00:00',
          updatedAt: new Date().toISOString(),
        })
        .where(eq(games.id, gameId));

      // Update team stats
      const homeWon = homeScore > awayScore;
      const awayWon = awayScore > homeScore;
      const tie = homeScore === awayScore;

      // Home team stats
      const homeStatsResult = await db
        .select()
        .from(teamStats)
        .where(and(eq(teamStats.teamId, homeTeamId), eq(teamStats.seasonId, seasonId)))
        .limit(1);

      if (homeStatsResult.length > 0) {
        const stats = homeStatsResult[0];
        await db
          .update(teamStats)
          .set({
            wins: stats.wins + (homeWon ? 1 : 0),
            losses: stats.losses + (awayWon ? 1 : 0),
            ties: stats.ties + (tie ? 1 : 0),
            pointsFor: stats.pointsFor + homeScore,
            pointsAgainst: stats.pointsAgainst + awayScore,
            updatedAt: new Date().toISOString(),
          })
          .where(and(eq(teamStats.teamId, homeTeamId), eq(teamStats.seasonId, seasonId)));
      }

      // Away team stats
      const awayStatsResult = await db
        .select()
        .from(teamStats)
        .where(and(eq(teamStats.teamId, awayTeamId), eq(teamStats.seasonId, seasonId)))
        .limit(1);

      if (awayStatsResult.length > 0) {
        const stats = awayStatsResult[0];
        await db
          .update(teamStats)
          .set({
            wins: stats.wins + (awayWon ? 1 : 0),
            losses: stats.losses + (homeWon ? 1 : 0),
            ties: stats.ties + (tie ? 1 : 0),
            pointsFor: stats.pointsFor + awayScore,
            pointsAgainst: stats.pointsAgainst + homeScore,
            updatedAt: new Date().toISOString(),
          })
          .where(and(eq(teamStats.teamId, awayTeamId), eq(teamStats.seasonId, seasonId)));
      }

      // Log completion with team names
      const homeTeamAbbr = await this.getTeamAbbreviation(homeTeamId);
      const awayTeamAbbr = await this.getTeamAbbreviation(awayTeamId);
      const winner = homeWon ? homeTeamAbbr : (awayWon ? awayTeamAbbr : 'TIE');
      console.log(`[BackgroundSim] FINAL: ${awayTeamAbbr} ${awayScore} @ ${homeTeamAbbr} ${homeScore} (Winner: ${winner})`);
    } catch (error) {
      console.error(`[BackgroundSim] Error completing game ${gameId}:`, error);
    } finally {
      // Stop the worker
      this.stopGameSimulation(gameId);
    }
  }

  /**
   * Stop simulation for a specific game
   */
  stopGameSimulation(gameId: string): void {
    const worker = this.workers.get(gameId);
    if (!worker) {
      return;
    }

    console.log(`[BackgroundSim] Stopping worker for game ${gameId}`);

    clearInterval(worker.intervalId);
    this.workers.delete(gameId);

    // Remove from week tracking
    for (const [week, gameIds] of this.weekSimulations.entries()) {
      if (gameIds.has(gameId)) {
        gameIds.delete(gameId);
        if (gameIds.size === 0) {
          this.weekSimulations.delete(week);
        }
        break;
      }
    }
  }

  /**
   * Stop all simulations for a week
   */
  stopWeekSimulation(week: number): void {
    console.log(`[BackgroundSim] Stopping all simulations for week ${week}`);

    const gameIds = this.weekSimulations.get(week);
    if (!gameIds) {
      return;
    }

    for (const gameId of gameIds) {
      this.stopGameSimulation(gameId);
    }

    this.weekSimulations.delete(week);
  }

  /**
   * Get current status of all simulating games for a week
   */
  async getSimulationStatus(week: number): Promise<BackgroundGameStatus[]> {
    const gameIds = this.weekSimulations.get(week);
    if (!gameIds) {
      return [];
    }

    const statuses: BackgroundGameStatus[] = [];

    for (const gameId of gameIds) {
      const worker = this.workers.get(gameId);
      if (!worker) continue;

      // Format time remaining as MM:SS
      const minutes = Math.floor(worker.timeRemaining / 60);
      const seconds = worker.timeRemaining % 60;
      const timeRemaining = `${minutes}:${seconds.toString().padStart(2, '0')}`;

      statuses.push({
        gameId,
        homeTeamId: worker.homeTeamId,
        awayTeamId: worker.awayTeamId,
        homeScore: worker.homeScore,
        awayScore: worker.awayScore,
        quarter: worker.quarter,
        timeRemaining,
        status: worker.isCompleted ? 'completed' : 'in_progress',
        lastPlayDescription: worker.lastPlayDescription,
        lastScoringTeam: worker.lastScoringTeam,
      });
    }

    return statuses;
  }

  /**
   * Get play interval based on simulation speed
   * Background games run faster to finish around same time as user's game
   */
  private getPlayInterval(speed: SimulationSpeed): number {
    switch (speed) {
      case 'fast':
        return 400; // 2.5 plays per second (very fast)
      case 'normal':
        return 600; // ~1.67 plays per second (balanced)
      case 'slow':
        return 1200; // ~0.83 plays per second (slower)
      default:
        return 600;
    }
  }

  /**
   * Pause all simulations for a week (keeps state, stops intervals)
   */
  pauseWeekSimulation(week: number): void {
    console.log(`[BackgroundSim] Pausing all simulations for week ${week}`);

    const gameIds = this.weekSimulations.get(week);
    if (!gameIds) {
      return;
    }

    for (const gameId of gameIds) {
      const worker = this.workers.get(gameId);
      if (worker && worker.intervalId) {
        clearInterval(worker.intervalId);
        worker.intervalId = null as any;
      }
    }
  }

  /**
   * Resume all simulations for a week (restarts intervals)
   */
  resumeWeekSimulation(week: number, simulationSpeed: SimulationSpeed = 'normal'): void {
    console.log(`[BackgroundSim] Resuming all simulations for week ${week}`);

    const gameIds = this.weekSimulations.get(week);
    if (!gameIds) {
      return;
    }

    const playInterval = this.getPlayInterval(simulationSpeed);

    for (const gameId of gameIds) {
      const worker = this.workers.get(gameId);
      if (worker && !worker.intervalId && !worker.isCompleted) {
        const intervalId = setInterval(async () => {
          await this.executeBackgroundPlay(gameId);
        }, playInterval);
        worker.intervalId = intervalId;
      }
    }
  }

  /**
   * Stop all simulations (cleanup)
   */
  stopAll(): void {
    console.log(`[BackgroundSim] Stopping all simulations`);

    for (const gameId of this.workers.keys()) {
      this.stopGameSimulation(gameId);
    }

    this.workers.clear();
    this.weekSimulations.clear();
  }

  /**
   * Get active worker count
   */
  getActiveWorkerCount(): number {
    return this.workers.size;
  }
}

// Export singleton instance
export const backgroundGameSimulation = new BackgroundGameSimulationService();
