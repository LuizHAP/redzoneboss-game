/**
 * BackgroundGameSimulationFacade - Facade for backward compatibility
 *
 * Provides a unified interface to the background game simulation services,
 * maintaining backward compatibility with the old monolithic API while
 * delegating to the new focused services.
 */

import { and, eq } from 'drizzle-orm';
import { v4 as uuidv4 } from 'uuid';

import { GameStateService } from './GameStateService';
import { LiveGameService } from './LiveGameService';
import { trackPlayerStats } from './playerStatsTracker';
import { PlayExecutionService } from './PlayExecutionService';
import { recordPossession, trackTeamStats } from './teamStatsTracker';
import type { BackgroundGameStatus, SimulationSpeed } from './types';
import { WorkerOrchestrationService } from './WorkerOrchestrationService';

import { getDatabase } from '@/db/connection';
import { games, plays, teamStats } from '@/db/schema';
import { simulateGameQuick } from '@/simulation/SimulationService';

export class BackgroundGameSimulationFacade {
  constructor(
    // private gameStateService: GameStateService, // Reserved for future use
    private playExecutionService: PlayExecutionService,
    private workerOrchestrationService: WorkerOrchestrationService,
    private liveGameService: LiveGameService
  ) {
    // All dependencies injected for executeLivePlay implementation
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
   * Resume simulating all games in a week
   * Delegates to WorkerOrchestrationService
   */
  resumeWeekSimulation(week: number, speed: SimulationSpeed = 'normal'): void {
    this.workerOrchestrationService.resumeWeekSimulation(week, speed);
  }

  /**
   * Pause simulating all games in a week
   * Delegates to WorkerOrchestrationService
   */
  pauseWeekSimulation(week: number): void {
    this.workerOrchestrationService.pauseWeekSimulation(week);
  }

  /**
   * Accelerate simulating all games in a week
   * Delegates to WorkerOrchestrationService
   * TODO: Implement in WorkerOrchestrationService
   */
  accelerateWeekSimulation(_week: number): void {
    // TODO: Not yet implemented in WorkerOrchestrationService
    console.warn('[BackgroundSim] accelerateWeekSimulation not yet implemented');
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

    // TypeScript knows db is non-null here after the check
    const dbNonNull = db!;
    const workers = this.workerOrchestrationService.getAllWorkers();

    const statuses: BackgroundGameStatus[] = [];

    for (const gameId of gameIds) {
      const worker = workers.get(gameId);
      if (worker === undefined) continue;

      // Format time remaining as MM:SS
      const minutes = Math.floor(worker.timeRemaining / 60);
      const seconds = worker.timeRemaining % 60;
      const timeRemaining = `${minutes}:${seconds.toString().padStart(2, '0')}`;

      // Fetch team stats for records
      const [homeStats, awayStats] = await Promise.all([
        dbNonNull
          .select()
          .from(teamStats)
          .where(
            and(eq(teamStats.teamId, worker.homeTeamId), eq(teamStats.seasonId, worker.seasonId))
          )
          .limit(1),
        dbNonNull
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

    const dbNonNull = db!;

    console.log(`[BackgroundSim] Simulating game ${gameId} instantly`);

    // Get the game
    const game = await dbNonNull.select().from(games).where(eq(games.id, gameId)).limit(1);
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
   * Uses LiveGameService for state persistence, PlayExecutionService for NFL-realistic execution
   */
  async executeLivePlay(
    gameId: string,
    playType:
      | 'run'
      | 'pass'
      | 'punt'
      | 'field_goal'
      | 'kickoff'
      | 'extra_point'
      | 'two_point_conversion'
      | 'kneel'
      | 'spike',
    tacticalDecision?: 'punt' | 'field_goal' | 'go_for_it'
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
    const db = getDatabase();
    if (db === undefined || db === null) {
      throw new Error('Database not available');
    }

    // 1. Get or create live game state
    let liveState = this.liveGameService.getState(gameId);
    if (!liveState) {
      liveState = await this.liveGameService.initializeGame(gameId);
    }

    const { worker } = liveState;

    // 2. Execute opening kickoff if this is the first play
    if (worker.playCount === 0) {
      await this.executeOpeningKickoff(db, worker);
    }

    // 3. Override playType based on tactical decision (for 4th down)
    let finalPlayType = playType;
    if (worker.down === 4 && tacticalDecision) {
      if (tacticalDecision === 'punt') {
        finalPlayType = 'punt';
      } else if (tacticalDecision === 'field_goal') {
        finalPlayType = 'field_goal';
      }
      // If 'go_for_it', keep the original playType (run or pass)
    }

    // 4. Check if game is already over
    if (worker.isCompleted) {
      throw new Error('Game is already completed');
    }

    // Check if game should be over (4th quarter, time expired)
    if (worker.quarter >= 4 && worker.timeRemaining <= 0) {
      await this.completeGame(gameId);
      worker.isCompleted = true;
      this.liveGameService.updateState(gameId, worker);
      throw new Error('Game is over');
    }

    // 5. Store initial state for response
    const initialQuarter = worker.quarter;

    // 6. Execute the play using NFL-realistic logic
    const playResult = this.playExecutionService.executePlay(
      worker,
      finalPlayType as 'run' | 'pass' | 'punt' | 'field_goal' | 'kickoff'
    );

    // 7. Track team game stats
    trackTeamStats(worker, finalPlayType, playResult);

    // 8. Track player stats
    await trackPlayerStats(worker, finalPlayType, playResult);

    // 9. Save play to database
    await this.savePlayToDatabase(db, worker, finalPlayType, playResult);

    // 10. Store play result for response (before modifying state)
    const isHome = worker.possession === 'home';
    const teamAbbreviation = isHome
      ? (worker.homeTeamAbbreviation ?? undefined)
      : (worker.awayTeamAbbreviation ?? undefined);
    const playerName =
      playResult.playerId !== undefined && worker.playerNames !== undefined
        ? worker.playerNames.get(playResult.playerId)
        : undefined;

    const playResponse: {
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
      playerName?: string;
      teamAbbreviation?: string;
    } = {
      quarter: initialQuarter,
      time: this.formatTime(worker.timeRemaining),
      down: worker.down,
      distance: worker.distance,
      yardLine: worker.yardLine,
      playType: finalPlayType,
      result: playResult.result,
      yardsGained: playResult.yards,
      description: playResult.description,
      points: playResult.points,
    };

    if (playerName !== undefined) playResponse.playerName = playerName;
    if (teamAbbreviation !== undefined) playResponse.teamAbbreviation = teamAbbreviation;

    // 11. CRITICAL: Save scoring team BEFORE possession changes
    const scoringTeam = worker.possession;

    // 12. Update game state based on play result
    await this.updateGameStateAfterPlay(db, worker, playResult, scoringTeam);

    // 12.5. Decrement time remaining based on play duration
    worker.timeRemaining -= playResult.timeElapsed;

    // 13. Handle end of quarter
    await this.handleEndOfQuarter(db, worker);

    // 14. Increment play count and update timestamp
    worker.playCount++;
    worker.lastUpdate = new Date();

    // 15. Update live state
    this.liveGameService.updateState(gameId, worker);

    // 16. Update database
    await this.updateGameInDatabase(gameId, worker);

    // 17. Check if game is over after this play
    if (worker.quarter >= 4 && worker.timeRemaining <= 0) {
      await this.completeGame(gameId);
      worker.isCompleted = true;
      this.liveGameService.updateState(gameId, worker);
    }

    // 18. Format response
    return this.formatLivePlayResponse(worker, playResponse);
  }

  /**
   * Execute opening kickoff for a new game
   */
  private async executeOpeningKickoff(
    db: ReturnType<typeof getDatabase>,
    worker: import('./types').BackgroundGameWorker
  ): Promise<void> {
    if (!db) throw new Error('Database not available');

    // Determine who kicks off (coin toss winner usually defers, so we'll randomize)
    // For simplicity, the team with "possession" will receive the kickoff
    const kickingTeam = worker.possession === 'home' ? 'away' : 'home';

    // Set kicking team's position for kickoff
    worker.possession = kickingTeam;
    worker.down = 1;
    worker.distance = 10;
    worker.yardLine = worker.possession === 'home' ? 35 : 65; // Kicking from own 35

    // Execute kickoff
    const kickoffResult = this.playExecutionService.executePlay(worker, 'kickoff');

    // Track the kickoff play
    await db!.insert(plays).values({
      id: uuidv4(),
      gameId: worker.gameId,
      quarter: worker.quarter,
      time: this.formatTime(worker.timeRemaining),
      down: 1,
      distance: 10,
      yardLine: worker.yardLine,
      playType: 'kickoff',
      result: kickoffResult.result,
      yardsGained: kickoffResult.yards,
      playerId: kickoffResult.playerId ?? null,
      secondaryPlayerId: kickoffResult.receiverId ?? null,
      description: kickoffResult.description,
      teamId: worker.possession === 'home' ? worker.homeTeamId : worker.awayTeamId,
      isScoring: false,
    });

    // Update yard line based on kickoff result
    worker.yardLine = Math.min(100, Math.max(1, worker.yardLine + kickoffResult.yards));

    // Decrement time for kickoff
    worker.timeRemaining -= kickoffResult.timeElapsed;

    // Flip possession to receiving team (they now have the ball)
    worker.possession = kickingTeam === 'home' ? 'away' : 'home';
    worker.down = 1;
    worker.distance = 10;

    // Record possession for kicking team (they just had the ball)
    recordPossession(worker, worker.possession === 'home' ? worker.awayTeamId : worker.homeTeamId);
  }

  /**
   * Update game state after a play is executed
   */
  private async updateGameStateAfterPlay(
    db: ReturnType<typeof getDatabase>,
    worker: import('./types').BackgroundGameWorker,
    playResult: import('./types').PlayResult,
    scoringTeam: 'home' | 'away'
  ): Promise<void> {
    const isTurnover =
      playResult.result === 'turnover' ||
      playResult.result === 'interception' ||
      playResult.result === 'fumble';

    if (isTurnover) {
      worker.possession = worker.possession === 'home' ? 'away' : 'home';
      worker.down = 1;
      worker.distance = 10;
      worker.yardLine = 20;
    } else if (playResult.result === 'touchdown') {
      // Touchdown + extra point completed, execute kickoff
      this.handleScoringPlay(worker, scoringTeam, 6);
      await this.executeExtraPoint(worker, scoringTeam);
      await this.executeKickoffAfterScore(db, worker, scoringTeam);
    } else if (playResult.result === 'field_goal') {
      // Field goal completed, execute kickoff
      this.handleScoringPlay(worker, scoringTeam, 3);
      await this.executeKickoffAfterScore(db, worker, scoringTeam);
    } else if (playResult.result === 'punt') {
      // Punt - possession changes to other team
      worker.possession = worker.possession === 'home' ? 'away' : 'home';
      worker.down = 1;
      worker.distance = 10;
      // yardLine stays where it landed after punt (set in executePlay)
    } else if (playResult.yards >= worker.distance) {
      // First down
      worker.down = 1;
      worker.distance = 10;
      if (playResult.result !== 'touchdown') {
        worker.yardLine = Math.min(100, worker.yardLine + playResult.yards);
      }
    } else {
      // Didn't get first down
      worker.down++;
      worker.distance -= playResult.yards;
      if (playResult.result !== 'touchdown') {
        worker.yardLine = Math.min(100, worker.yardLine + playResult.yards);
      }
    }

    // Handle safety (2 points for other team)
    if (playResult.result === 'safety') {
      if (worker.possession === 'home') {
        worker.awayScore += 2;
      } else {
        worker.homeScore += 2;
      }
      worker.lastScoringTeam = worker.possession === 'home' ? 'away' : 'home';

      // After safety, kick the ball to the other team (free kick)
      worker.possession = worker.possession === 'home' ? 'away' : 'home';
      worker.down = 1;
      worker.distance = 10;
      worker.yardLine = worker.possession === 'home' ? 35 : 65;
    }

    // Check for turnover on downs
    if (worker.down > 4) {
      worker.possession = worker.possession === 'home' ? 'away' : 'home';
      worker.down = 1;
      worker.distance = 10;
      worker.yardLine = 20;
    }
  }

  /**
   * Handle scoring play (update score)
   */
  private handleScoringPlay(
    worker: import('./types').BackgroundGameWorker,
    scoringTeam: 'home' | 'away',
    points: number
  ): void {
    if (scoringTeam === 'home') {
      worker.homeScore += points;
    } else {
      worker.awayScore += points;
    }
    worker.lastScoringTeam = scoringTeam;
  }

  /**
   * Execute extra point attempt (94% success rate)
   */
  private async executeExtraPoint(
    worker: import('./types').BackgroundGameWorker,
    scoringTeam: 'home' | 'away'
  ): Promise<void> {
    const db = getDatabase();
    if (db === undefined || db === null) return;

    const dbNonNull = db;

    const xpSuccess = Math.random() < 0.94;
    if (xpSuccess) {
      if (scoringTeam === 'home') {
        worker.homeScore += 1;
      } else {
        worker.awayScore += 1;
      }
    }

    const teamAbbr =
      scoringTeam === 'home'
        ? (worker.homeTeamAbbreviation ?? 'Home')
        : (worker.awayTeamAbbreviation ?? 'Away');
    const xpDescription = xpSuccess
      ? `${teamAbbr} extra point is GOOD!`
      : `${teamAbbr} extra point is NO GOOD!`;

    await dbNonNull.insert(plays).values({
      id: uuidv4(),
      gameId: worker.gameId,
      quarter: worker.quarter,
      time: this.formatTime(worker.timeRemaining),
      down: 0,
      distance: 0,
      yardLine: 98,
      playType: 'extra_point',
      result: xpSuccess ? 'extra_point_good' : 'extra_point_missed',
      yardsGained: 0,
      playerId: null,
      description: xpDescription,
      teamId: scoringTeam === 'home' ? worker.homeTeamId : worker.awayTeamId,
      isScoring: xpSuccess,
    });

    // Extra points take minimal time (5 seconds)
    worker.timeRemaining -= 5;
  }

  /**
   * Execute kickoff after a score (touchdown or field goal)
   */
  private async executeKickoffAfterScore(
    db: ReturnType<typeof getDatabase>,
    worker: import('./types').BackgroundGameWorker,
    scoringTeam: 'home' | 'away'
  ): Promise<void> {
    if (!db) throw new Error('Database not available');

    // Flip possession to RECEIVING team (opponent of scoring team)
    worker.possession = scoringTeam === 'home' ? 'away' : 'home';
    worker.down = 1;
    worker.distance = 10;
    worker.yardLine = worker.possession === 'home' ? 35 : 65; // Kicking team kicks from their 35

    // Execute kickoff (with receiving team as "possession" for yard line calculation)
    const kickoffResult = this.playExecutionService.executePlay(worker, 'kickoff');

    // Track the kickoff play
    await db!.insert(plays).values({
      id: uuidv4(),
      gameId: worker.gameId,
      quarter: worker.quarter,
      time: this.formatTime(worker.timeRemaining),
      down: 1,
      distance: 10,
      yardLine: worker.yardLine,
      playType: 'kickoff',
      result: kickoffResult.result,
      yardsGained: kickoffResult.yards,
      playerId: kickoffResult.playerId ?? null,
      secondaryPlayerId: kickoffResult.receiverId ?? null,
      description: kickoffResult.description,
      teamId: scoringTeam === 'home' ? worker.homeTeamId : worker.awayTeamId, // Kicking team recorded
      isScoring: false,
    });

    // Update yard line based on kickoff result (receiving team's yard line)
    worker.yardLine = Math.min(100, Math.max(1, worker.yardLine + kickoffResult.yards));

    // Decrement time for kickoff
    worker.timeRemaining -= kickoffResult.timeElapsed;

    // possession stays with receiving team (already set above)
  }

  /**
   * Handle end of quarter transitions
   */
  private async handleEndOfQuarter(
    db: ReturnType<typeof getDatabase>,
    worker: import('./types').BackgroundGameWorker
  ): Promise<void> {
    if (worker.timeRemaining <= 0 && worker.quarter < 4) {
      const previousQuarter = worker.quarter;
      worker.quarter++;
      worker.timeRemaining = 900;

      // After 1st and 3rd quarters, execute kickoff to start next half
      if (previousQuarter === 1 || previousQuarter === 3) {
        await this.executeQuarterTransitionKickoff(db, worker);
      } else {
        // After 2nd quarter (halftime), just flip possession, no kickoff
        worker.possession = worker.possession === 'home' ? 'away' : 'home';
        worker.down = 1;
        worker.distance = 10;
        worker.yardLine = 20;
      }
    }
  }

  /**
   * Execute kickoff after quarter transition (1st and 3rd quarters)
   */
  private async executeQuarterTransitionKickoff(
    db: ReturnType<typeof getDatabase>,
    worker: import('./types').BackgroundGameWorker
  ): Promise<void> {
    // Flip possession for kickoff (other team receives)
    worker.possession = worker.possession === 'home' ? 'away' : 'home';
    worker.down = 1;
    worker.distance = 10;
    worker.yardLine = worker.possession === 'home' ? 35 : 65; // Kicking team kicks from their 35

    // Execute kickoff
    const kickoffResult = this.playExecutionService.executePlay(worker, 'kickoff');

    // Track the kickoff play
    await db!.insert(plays).values({
      id: uuidv4(),
      gameId: worker.gameId,
      quarter: worker.quarter,
      time: '15:00',
      down: 1,
      distance: 10,
      yardLine: worker.yardLine,
      playType: 'kickoff',
      result: kickoffResult.result,
      yardsGained: kickoffResult.yards,
      playerId: kickoffResult.playerId ?? null,
      secondaryPlayerId: kickoffResult.receiverId ?? null,
      description: kickoffResult.description,
      teamId: worker.possession === 'home' ? worker.homeTeamId : worker.awayTeamId,
      isScoring: false,
    });

    // Update yard line based on kickoff result
    worker.yardLine = Math.min(100, Math.max(1, worker.yardLine + kickoffResult.yards));

    // Flip possession to receiving team
    worker.possession = worker.possession === 'home' ? 'away' : 'home';
  }

  /**
   * Save play to database
   */
  private async savePlayToDatabase(
    db: ReturnType<typeof getDatabase>,
    worker: import('./types').BackgroundGameWorker,
    playType: string,
    playResult: import('./types').PlayResult
  ): Promise<void> {
    if (!db) throw new Error('Database not available');

    const isScoring = playResult.points > 0;

    await db.insert(plays).values({
      id: uuidv4(),
      gameId: worker.gameId,
      quarter: worker.quarter,
      time: this.formatTime(worker.timeRemaining),
      down: worker.down,
      distance: worker.distance,
      yardLine: worker.yardLine,
      playType: playType as
        | 'run'
        | 'pass'
        | 'punt'
        | 'field_goal'
        | 'kickoff'
        | 'extra_point'
        | 'two_point_conversion'
        | 'kneel'
        | 'spike',
      result: playResult.result,
      yardsGained: playResult.yards,
      playerId: playResult.playerId ?? null,
      description: playResult.description,
      teamId: worker.possession === 'home' ? worker.homeTeamId : worker.awayTeamId,
      isScoring,
    });
  }

  /**
   * Update game in database
   */
  private async updateGameInDatabase(
    gameId: string,
    worker: import('./types').BackgroundGameWorker
  ): Promise<void> {
    const db = getDatabase();
    if (db === undefined || db === null) return;

    await db
      .update(games)
      .set({
        homeScore: worker.homeScore,
        awayScore: worker.awayScore,
        quarter: worker.quarter,
        timeRemaining: this.formatTime(worker.timeRemaining),
        status: worker.isCompleted ? 'completed' : 'in_progress',
        updatedAt: new Date().toISOString(),
      })
      .where(eq(games.id, gameId));
  }

  /**
   * Complete game and update status
   */
  private async completeGame(gameId: string): Promise<void> {
    const db = getDatabase();
    if (db === undefined || db === null) return;

    await db
      .update(games)
      .set({
        status: 'completed',
        updatedAt: new Date().toISOString(),
      })
      .where(eq(games.id, gameId));
  }

  /**
   * Format time as MM:SS
   */
  private formatTime(timeRemaining: number): string {
    const minutes = Math.floor(timeRemaining / 60);
    const seconds = timeRemaining % 60;
    return `${minutes}:${seconds.toString().padStart(2, '0')}`;
  }

  /**
   * Format field position for display (e.g., "Own 25" or "Opp 25")
   */
  private formatFieldPosition(yardLine: number, possession: 'home' | 'away'): string {
    if (possession === 'home') {
      // Home team has possession
      if (yardLine < 50) {
        // Home's own territory
        return `Own ${yardLine}`;
      } else {
        // Opponent's territory
        return `Opp ${100 - yardLine}`;
      }
    } else {
      // Away team has possession
      if (yardLine > 50) {
        // Away's own territory (from their perspective)
        return `Own ${100 - yardLine}`;
      } else {
        // Opponent's territory (home's side)
        return `Opp ${yardLine}`;
      }
    }
  }

  /**
   * Format live play response for API
   */
  private formatLivePlayResponse(
    worker: import('./types').BackgroundGameWorker,
    playResponse: {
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
      playerName?: string;
      teamAbbreviation?: string;
    }
  ): {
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
      playerName?: string;
      teamAbbreviation?: string;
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
  } {
    const timeRemainingStr = this.formatTime(worker.timeRemaining);
    const fieldPosition = this.formatFieldPosition(worker.yardLine, worker.possession);

    return {
      play: playResponse,
      gameState: {
        homeScore: worker.homeScore,
        awayScore: worker.awayScore,
        quarter: worker.quarter,
        timeRemaining: timeRemainingStr,
        down: worker.down,
        distance: worker.distance,
        yardLine: worker.yardLine,
        possession: worker.possession,
        fieldPosition,
        isCompleted: worker.isCompleted,
      },
      nextDown: {
        down: worker.down,
        distance: worker.distance,
        yardLine: worker.yardLine,
        possession: worker.possession,
        fieldPosition,
      },
    };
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
