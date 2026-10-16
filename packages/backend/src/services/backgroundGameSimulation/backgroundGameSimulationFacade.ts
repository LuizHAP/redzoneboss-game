/**
 * BackgroundGameSimulationFacade - Facade for backward compatibility
 *
 * Provides a unified interface to the background game simulation services,
 * maintaining backward compatibility with the old monolithic API while
 * delegating to the new focused services.
 */

import { NFL_SCORING, OVERTIME, TIMEOUTS } from '@endzone/shared/constants/nfl.constants';
import { SCORING } from '@endzone/shared/constants/scoring.constants';
import { and, eq } from 'drizzle-orm';
import { v4 as uuidv4 } from 'uuid';

import {
  chooseBackgroundPlay,
  chooseConversionPlay,
  recordedPlayType,
  toPlayCall,
} from './chooseBackgroundPlay';
import { clientPlayCall } from './clientPlayCall';
import { LiveGameService } from './liveGameService';
import { loadTeamAbbreviations } from './loadTeamAbbreviations';
import { fallbackExtraPoint } from './playExecution/fallbackExtraPoint';
import {
  applySkillOutcome,
  applyFieldGoalOutcome,
  advanceQuarterViaSharedClock,
} from './playExecution/liveStateMachine';
import {
  resolveExtraPointViaSharedEngine,
  resolveTwoPointViaSharedEngine,
} from './playExecution/sharedEnginePlay';
import { PlayExecutionService, type PlayCall } from './playExecutionService';
import { extraPointPathOf, kickoffPathOf, playPathOf, twoPointPathOf } from './playPath';
import { followUpHighlight, highlightTeam, rememberHighlight, summarizePlay } from './playSummary';
import { replayOrphanedGames } from './replayOrphanedGames';
import { syncBackgroundGames } from './syncBackgroundGames';
import { recordPossession, trackTeamStats } from './teamStatsTracker';
import type {
  BackgroundGameStatus,
  BackgroundGameWorker,
  FollowUpPlayView,
  LiveGameStateView,
  LiveKickoff,
  LivePlayView,
  SimulationSpeed,
} from './types';
import { scoreboardGame, type WeekScoreboardGame } from './weekScoreboard';
import { WorkerOrchestrationService } from './workerOrchestrationService';
import { creditQuarterPoints, quarterScores } from './workerQuarterScores';
import { callTimeoutAfterPlay, resetTimeouts, timeoutsLeft } from './workerTimeouts';

import { getDatabase } from '@/db/connection';
import { games, plays, teamStats, players } from '@/db/schema/schema';
import { finalizeGame } from '@/services/gameFinalization/gameFinalization';
import { withGameLock } from '@/services/gameLock/gameLock';
import { ovrModifierService } from '@/services/ovrModifiers/ovrModifiers';
import { clockAfter } from '@/simulation/gameState/helpers';
import { resolveKickoff } from '@/simulation/kickoff/kickoff';
import { createGameModifiersGenerator } from '@/simulation/matchEngine/gameModifiersGenerator';
import {
  createOvertimeState,
  switchPossession,
  simulateOvertimeCoinToss,
} from '@/simulation/overtime/overtime';
import { specialTeamsPlayer } from '@/simulation/playGenerator/helpers/specialTeamsPlayer';
import { goesForTwo } from '@/simulation/playGenerator/playCalling/twoPoint';
import { createPlayGenerator } from '@/simulation/playGenerator/playGenerator';
import { simulateGameQuick, prepareTeamRoster } from '@/simulation/simulationService';

// A full game with overtime runs a few hundred plays; this only stops a game that never ends.
const MAX_ACCELERATED_PLAYS = 2000;

// The opening kickoff names the team that receives the 2nd half kickoff.
const hasKickedOff = (worker: BackgroundGameWorker) => worker.secondHalfReceiver !== undefined;

// A game runs about 150 plays; the cap only stops a stalled clock from looping forever
const MAX_PLAYS_TO_FINISH = 600;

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
    await this.workerOrchestrationService.stopWeekSimulation(week);
  }

  /**
   * Resume simulating all games in a week
   * Delegates to WorkerOrchestrationService
   */
  resumeWeekSimulation(week: number, speed: SimulationSpeed = 'normal'): void {
    // While the user plays a game of this week, its background games follow that game's clock.
    if (this.hasLiveGameInWeek(week)) return;
    this.workerOrchestrationService.resumeWeekSimulation(week, speed);
  }

  private hasLiveGameInWeek(week: number): boolean {
    return [...this.liveGameService.getAllGames().values()].some(
      ({ worker }) => worker.week === week && !worker.isCompleted
    );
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
  /**
   * Plays every unfinished background game of the week to its end right away. They finish
   * play by play, so advancing the week never freezes a game at a mid-game score.
   */
  async accelerateWeekSimulation(week: number, seasonId: string): Promise<void> {
    this.workerOrchestrationService.pauseWeekSimulation(week);
    for (const gameId of this.workerOrchestrationService.getWeekGameIds(week) ?? []) {
      for (let play = 0; play < MAX_ACCELERATED_PLAYS; play++) {
        const worker = this.workerOrchestrationService.getWorker(gameId);
        if (worker === undefined || worker.isCompleted) break;
        await this.executeBackgroundPlay(gameId);
      }
    }

    await replayOrphanedGames(
      week,
      seasonId,
      (gameId) =>
        this.workerOrchestrationService.getWorker(gameId) !== undefined ||
        this.liveGameService.getState(gameId) !== undefined
    );
  }

  /**
   * Get simulation status for all games in a week
   * Aggregates status from all workers for the week
   */
  /** The week's background games as the scoreboard shows them, from memory. */
  getWeekScoreboard(week: number): WeekScoreboardGame[] {
    const gameIds = this.workerOrchestrationService.getWeekGameIds(week);
    if (gameIds === undefined) return [];
    const workers = this.workerOrchestrationService.getAllWorkers();
    return [...gameIds].flatMap((gameId) => {
      const worker = workers.get(gameId);
      return worker === undefined ? [] : [scoreboardGame(worker)];
    });
  }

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
        ...(worker.lastHighlight !== undefined ? { lastHighlight: worker.lastHighlight } : {}),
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
   * Execute a single play in a background game (automatic, no user input)
   * This is called by the WorkerOrchestrationService interval callback
   */
  async executeBackgroundPlay(gameId: string): Promise<void> {
    return withGameLock(gameId, () => this.playBackgroundPlay(gameId));
  }

  private async playBackgroundPlay(gameId: string): Promise<void> {
    const worker = this.workerOrchestrationService.getWorker(gameId);
    if (!worker || worker.isCompleted) return;

    const db = getDatabase();
    if (!db) return;

    // Load players on first play if not already loaded
    if (worker.playCount === 0 && (!worker.homeQB || !worker.awayQB)) {
      await this.loadPlayersForWorker(db, worker);
      this.workerOrchestrationService.setWorker(gameId, worker);
    }

    if (worker.playCount === 0) {
      await this.executeOpeningKickoff(db, worker);
    }

    const call = chooseBackgroundPlay(worker);
    const playType = toPlayCall(call);

    // Execute the play using the same logic as live games
    const playResult = this.playExecutionService.executePlay(worker, playType, call);
    const recordedType = recordedPlayType(playType, playResult);
    callTimeoutAfterPlay(worker, playResult);
    const summary = summarizePlay(worker, recordedType, playResult);
    if (summary.safety) playResult.description = `${playResult.description}, SAFETY!`;

    // Track stats (player season stats are aggregated from plays at game completion)
    trackTeamStats(worker, recordedType, playResult);

    // Save play to database
    await this.savePlayToDatabase(db, worker, recordedType, playResult, summary.safety);

    // Score the play for the team that ran it before the clock runs out on a half, which
    // hands the ball to the other team (same order as live games).
    const scoringTeam = worker.possession;

    // Update worker state
    worker.playCount++;
    worker.lastUpdate = new Date();
    worker.lastPlayDescription = playResult.description;
    if (summary.scoringTeam !== undefined) worker.lastScoringTeam = summary.scoringTeam;
    rememberHighlight(
      worker,
      summary.highlight,
      highlightTeam(worker, summary),
      this.formatTime(worker.timeRemaining)
    );

    // The play's time comes off before it is scored: the extra point and the kickoff after a
    // score start from the clock the play left (same order as live games).
    worker.timeRemaining = clockAfter(worker.quarter, worker.timeRemaining, playResult.timeElapsed);

    // Update game state based on play result
    await this.updateGameStateAfterPlay(db, worker, playResult, scoringTeam);

    // Handle quarter transitions
    await this.handleEndOfQuarter(db, worker);

    // Update worker in orchestration service
    this.workerOrchestrationService.setWorker(gameId, worker);

    // Update database
    await this.updateGameInDatabase(gameId, worker);

    // CRITICAL: Check if game was completed during updateGameStateAfterPlay (e.g., overtime TD)
    // This needs to happen AFTER updateGameStateAfterPlay because that's where overtime completion is checked
    if (worker.isCompleted) {
      if (worker.intervalId) {
        clearInterval(worker.intervalId);
        worker.intervalId = null;
      }
      this.workerOrchestrationService.setWorker(gameId, worker);
      return;
    }

    // Check if game is over
    if (worker.quarter >= 4 && worker.timeRemaining <= 0) {
      // Regular season: one overtime period, and a game still tied after it is a tie.
      if (worker.homeScore === worker.awayScore && !worker.isOvertime) {
        await this.startOvertime(db, worker);
        this.workerOrchestrationService.setWorker(gameId, worker);
        await this.updateGameInDatabase(gameId, worker);
        return;
      }

      worker.isCompleted = true;
      await this.completeGame(gameId, { home: worker.homeScore, away: worker.awayScore });

      if (worker.intervalId) {
        clearInterval(worker.intervalId);
        worker.intervalId = null;
      }

      this.workerOrchestrationService.setWorker(gameId, worker);
    }
  }

  /**
   * Execute a single play in a live game
   * Uses LiveGameService for state persistence, PlayExecutionService for NFL-realistic execution
   */
  /**
   * Plays a live game out on the server, the server calling every play, until it ends: one
   * request instead of one per play.
   */
  async finishLiveGame(gameId: string): Promise<LiveGameStateView> {
    for (let play = 0; play < MAX_PLAYS_TO_FINISH; play++) {
      try {
        const { gameState } = await this.executeLivePlay(gameId, 'auto');
        if (gameState.isCompleted) return gameState;
      } catch (error) {
        const message = error instanceof Error ? error.message : '';
        if (message !== 'Game is over' && message !== 'Game is already completed') throw error;
        break;
      }
    }
    const worker = this.liveGameService.getState(gameId)?.worker;
    if (worker === undefined) throw new Error('Live game not found');
    return this.formatLiveGameState(worker);
  }

  /** Drops the game's live state, so its next kickoff starts from what the database holds */
  forgetLiveGame(gameId: string): void {
    this.liveGameService.cleanup(gameId);
  }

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
      | 'spike'
      | 'auto',
    tacticalDecision?: 'punt' | 'field_goal' | 'go_for_it'
  ): Promise<ReturnType<BackgroundGameSimulationFacade['formatLivePlayResponse']>> {
    return withGameLock(gameId, () => this.playLivePlay(gameId, playType, tacticalDecision));
  }

  private async playLivePlay(
    gameId: string,
    playType: Parameters<BackgroundGameSimulationFacade['executeLivePlay']>[1],
    tacticalDecision?: 'punt' | 'field_goal' | 'go_for_it'
  ): Promise<ReturnType<BackgroundGameSimulationFacade['formatLivePlayResponse']>> {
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

    // 1.5. Load players on first play if not already loaded
    if (worker.playCount === 0 && (!worker.homeQB || !worker.awayQB)) {
      await this.loadPlayersForWorker(db, worker);
      this.liveGameService.updateState(gameId, worker);
    }

    // 2. Execute opening kickoff if this is the first play
    if (worker.playCount === 0 && !hasKickedOff(worker)) {
      await this.executeOpeningKickoff(db, worker);
    }

    // 3. A punt or field goal only where the client may ask for one (4th down, in range)
    const asked = clientPlayCall(playType, tacticalDecision, worker);
    let finalPlayType: typeof playType | PlayCall = asked.playType;

    // 3.5. CRITICAL FIX: Handle quarter transition BEFORE executing play if time is expired
    // This prevents the game from getting stuck when time reaches 00:00
    if (worker.timeRemaining <= 0 && worker.quarter < 4) {
      await this.handleEndOfQuarter(db, worker);
      this.liveGameService.updateState(gameId, worker);
    }

    // 4. Check if game is already over
    if (worker.isCompleted) {
      throw new Error('Game is already completed');
    }

    // Check if game should be over (4th quarter, time expired)
    if (worker.quarter >= 4 && worker.timeRemaining <= 0) {
      await this.completeGame(gameId, { home: worker.homeScore, away: worker.awayScore });
      worker.isCompleted = true;
      this.liveGameService.updateState(gameId, worker);
      throw new Error('Game is over');
    }

    // 5. Store initial state for response
    const initialQuarter = worker.quarter;

    // 5.5. Call the play the way the play caller does when the client leaves it to the server.
    let call: import('@endzone/shared/types/simulation').OffensivePlayCall | undefined;
    if (finalPlayType === 'auto') {
      call =
        worker.down === 4 && asked.decision === 'go_for_it'
          ? chooseConversionPlay(worker)
          : chooseBackgroundPlay(worker);
      finalPlayType = toPlayCall(call);
    }

    // 6. Execute the play using NFL-realistic logic
    const playResult = this.playExecutionService.executePlay(
      worker,
      finalPlayType as PlayCall,
      call
    );
    const recordedType = recordedPlayType(finalPlayType as PlayCall, playResult);
    callTimeoutAfterPlay(worker, playResult);
    const summary = summarizePlay(worker, recordedType, playResult);
    if (summary.safety) playResult.description = `${playResult.description}, SAFETY!`;

    // 7. Track team game stats (player season stats are aggregated from plays
    //    at game completion by finalizeGame)
    trackTeamStats(worker, recordedType, playResult);

    // 9. Save play to database
    await this.savePlayToDatabase(db, worker, recordedType, playResult, summary.safety);

    // 10. Store play result for response (before modifying state)
    const isHome = worker.possession === 'home';
    const teamAbbreviation = isHome
      ? (worker.homeTeamAbbreviation ?? undefined)
      : (worker.awayTeamAbbreviation ?? undefined);
    const playerName =
      playResult.playerId !== undefined && worker.playerNames !== undefined
        ? worker.playerNames.get(playResult.playerId)
        : undefined;

    const playResponse: LivePlayView = {
      quarter: initialQuarter,
      time: this.formatTime(worker.timeRemaining),
      down: worker.down,
      distance: worker.distance,
      yardLine: worker.yardLine,
      offense: worker.possession,
      playType: recordedType,
      result: playResult.result,
      yardsGained: playResult.yards,
      description: playResult.description,
      ...summary,
      path: playPathOf({
        playType: recordedType,
        result: playResult.result,
        yardLine: worker.yardLine,
        yardsGained: playResult.yards,
        isScoring: playResult.sharedOutcome?.isScoring ?? playResult.points > 0,
        ...(playResult.sharedOutcome ? { outcome: playResult.sharedOutcome } : {}),
        ...(playResult.kickYards !== undefined ? { kickYards: playResult.kickYards } : {}),
        ...(playResult.returnYards !== undefined ? { returnYards: playResult.returnYards } : {}),
      }),
    };
    rememberHighlight(worker, summary.highlight, highlightTeam(worker, summary), playResponse.time);

    if (playerName !== undefined) playResponse.playerName = playerName;
    if (teamAbbreviation !== undefined) playResponse.teamAbbreviation = teamAbbreviation;

    // 11. CRITICAL: Save scoring team BEFORE possession changes
    const scoringTeam = worker.possession;

    // 12. Decrement time remaining based on play duration, but never go below 0. The extra
    //     point and the kickoff after a score start from the clock the play left.
    worker.timeRemaining = clockAfter(worker.quarter, worker.timeRemaining, playResult.timeElapsed);

    // 12.5. Update game state based on play result
    worker.followUps = [];
    await this.updateGameStateAfterPlay(db, worker, playResult, scoringTeam);

    // 13. Handle end of quarter
    await this.handleEndOfQuarter(db, worker);
    const followUps = worker.followUps;
    delete worker.followUps;

    // 14. Increment play count and update timestamp
    worker.playCount++;
    worker.lastUpdate = new Date();

    // 15. Update live state
    this.liveGameService.updateState(gameId, worker);

    // 16. Update database
    await this.updateGameInDatabase(gameId, worker);

    // 17. Check if game is over after this play
    if (worker.quarter >= 4 && worker.timeRemaining <= 0) {
      // Regular season: one overtime period, and a game still tied after it is a tie.
      if (worker.homeScore === worker.awayScore && !worker.isOvertime) {
        await this.startOvertime(db, worker);
        this.liveGameService.updateState(gameId, worker);
        await this.updateGameInDatabase(gameId, worker);
      } else {
        await this.completeGame(gameId, { home: worker.homeScore, away: worker.awayScore });
        worker.isCompleted = true;
        this.liveGameService.updateState(gameId, worker);
      }
    }

    await syncBackgroundGames(worker, this.workerOrchestrationService, (id) =>
      this.executeBackgroundPlay(id)
    );

    // 18. Format response
    return this.formatLivePlayResponse(worker, playResponse, followUps);
  }

  /**
   * [GR-ENGINE-0] Single source of truth for kickoff field position in the
   * live/background worker.
   *
   * Resolves the kick through the shared `resolveKickoff` (own-relative, seeded
   * by `worker.rng`) so the receiving team's starting line of scrimmage is
   * IDENTICAL to MatchEngine, records the play, and hands the ball to the
   * receiving team. Every kickoff path (opening, after a score, quarter
   * transition, overtime, safety free-kick) funnels through here so field
   * position can never drift between them.
   */
  private async applyKickoff(
    db: NonNullable<ReturnType<typeof getDatabase>>,
    worker: import('./types').BackgroundGameWorker,
    kickingTeam: 'home' | 'away',
    receivingTeam: 'home' | 'away',
    opts: { time: string; description?: string }
  ): Promise<LiveKickoff> {
    const kickoff = resolveKickoff(worker.rng);
    // Overtime ends on the scores it checks after each play, so its kicks are never run back.
    const isReturnTouchdown = kickoff.isReturnTouchdown && !worker.isOvertime;

    const kickingAbbr =
      kickingTeam === 'home'
        ? (worker.homeTeamAbbreviation ?? 'Home')
        : (worker.awayTeamAbbreviation ?? 'Away');
    const receivingAbbr =
      receivingTeam === 'home'
        ? (worker.homeTeamAbbreviation ?? 'Home')
        : (worker.awayTeamAbbreviation ?? 'Away');

    const description =
      opts.description ??
      (kickoff.isTouchback
        ? `${kickingAbbr} kicks it deep for a touchback. ${receivingAbbr} start at their ${kickoff.startingYardLine}.`
        : isReturnTouchdown
          ? `${kickingAbbr} kicks it ${kickoff.kickDistance} yards, ${receivingAbbr} return it ${kickoff.returnYards} yards for a TOUCHDOWN!`
          : `${kickingAbbr} kicks it ${kickoff.kickDistance} yards, ${receivingAbbr} return it ${kickoff.returnYards} yards to their ${kickoff.startingYardLine}.`);

    await db.insert(plays).values({
      id: uuidv4(),
      gameId: worker.gameId,
      quarter: worker.quarter,
      time: opts.time,
      down: 1,
      distance: 10,
      yardLine: kickoff.startingYardLine,
      playType: 'kickoff',
      result: isReturnTouchdown
        ? 'return_touchdown'
        : kickoff.isTouchback
          ? 'touchback'
          : 'kickoff',
      yardsGained: kickoff.returnYards,
      playerId: null,
      secondaryPlayerId: null,
      description,
      teamId: kickingTeam === 'home' ? worker.homeTeamId : worker.awayTeamId,
      isScoring: isReturnTouchdown,
    });

    // Hand the ball to the receiving team at their own-relative starting spot.
    worker.possession = receivingTeam;
    worker.down = 1;
    worker.distance = 10;
    worker.yardLine = kickoff.startingYardLine;

    worker.timeRemaining = clockAfter(worker.quarter, worker.timeRemaining, kickoff.timeElapsed);

    const kickoffHighlight = followUpHighlight(worker, 'kickoff', isReturnTouchdown);
    rememberHighlight(worker, kickoffHighlight, receivingTeam, opts.time);
    const path = kickoffPathOf({ ...kickoff, isReturnTouchdown });
    worker.followUps?.push({
      playType: 'kickoff',
      result: isReturnTouchdown
        ? 'return_touchdown'
        : kickoff.isTouchback
          ? 'touchback'
          : 'kickoff',
      description,
      team: kickingTeam,
      points: isReturnTouchdown ? SCORING.TOUCHDOWN : 0,
      ...(isReturnTouchdown ? { scoringTeam: receivingTeam } : {}),
      highlight: kickoffHighlight,
      quarter: worker.quarter,
      path,
    });

    const receivingTeamId = receivingTeam === 'home' ? worker.homeTeamId : worker.awayTeamId;
    recordPossession(worker, receivingTeamId);

    if (isReturnTouchdown) await this.scoreTouchdown(db, worker, receivingTeam);

    return {
      ...kickoff,
      isReturnTouchdown,
      kickingTeam,
      receivingTeam,
      description,
      highlight: kickoffHighlight,
      path,
    };
  }

  /**
   * Execute opening kickoff for a new game.
   * The team currently marked with possession receives; the other team kicks.
   */
  private async executeOpeningKickoff(
    db: ReturnType<typeof getDatabase>,
    worker: import('./types').BackgroundGameWorker
  ): Promise<LiveKickoff> {
    if (!db) throw new Error('Database not available');

    const receivingTeam = worker.possession;
    const kickingTeam = receivingTeam === 'home' ? 'away' : 'home';

    // The opening kicker receives the 2nd-half kickoff (standard NFL rule).
    worker.secondHalfReceiver = kickingTeam;

    return this.applyKickoff(db, worker, kickingTeam, receivingTeam, {
      time: this.formatTime(worker.timeRemaining),
    });
  }

  /** Kicks off a live game to the team the coin toss gave the ball, before its first snap. */
  async executeLiveOpeningKickoff(
    gameId: string,
    receivingTeam: 'home' | 'away'
  ): Promise<{ kickoff: LiveKickoff; gameState: LiveGameStateView }> {
    return withGameLock(gameId, () => this.playLiveOpeningKickoff(gameId, receivingTeam));
  }

  private async playLiveOpeningKickoff(
    gameId: string,
    receivingTeam: 'home' | 'away'
  ): Promise<{ kickoff: LiveKickoff; gameState: LiveGameStateView }> {
    const db = getDatabase();
    if (!db) throw new Error('Database not available');

    const { worker } =
      this.liveGameService.getState(gameId) ?? (await this.liveGameService.initializeGame(gameId));
    if (worker.playCount > 0 || hasKickedOff(worker)) {
      throw new Error('Game has already kicked off');
    }
    if (!worker.homeQB || !worker.awayQB) await this.loadPlayersForWorker(db, worker);

    worker.possession = receivingTeam;
    const kickoff = await this.executeOpeningKickoff(db, worker);
    this.liveGameService.updateState(gameId, worker);
    await this.updateGameInDatabase(gameId, worker);

    return { kickoff, gameState: this.formatLiveGameState(worker) };
  }

  /**
   * Check if a scoring play should end the game in overtime
   * Implements NFL overtime rules:
   * - First possession TD = game over immediately
   * - After both teams have possessed, any score = game over (sudden death)
   *
   * @returns true if the game should end, false otherwise
   */
  private checkOvertimeGameOver(
    worker: import('./types').BackgroundGameWorker,
    scoringType: 'touchdown' | 'field_goal' | 'safety',
    scoringTeam: 'home' | 'away'
  ): boolean {
    // Not in overtime, don't end game
    if (!worker.isOvertime || !worker.overtimeState) {
      return false;
    }

    const otState = worker.overtimeState;

    // First possession TD = game over immediately
    if (!otState.firstPossessionComplete && scoringType === 'touchdown') {
      otState.isOver = true;
      otState.winner = scoringTeam;
      worker.isCompleted = true;
      return true;
    }

    // Mark first possession as complete if it wasn't already
    if (!otState.firstPossessionComplete) {
      otState.firstPossessionComplete = true;
    }

    // Mark the current team's possession as complete
    if (otState.possession === 'home') {
      otState.homePossessionComplete = true;
      worker.homeTeamHasPossessedInOT = true;
    } else if (otState.possession === 'away') {
      otState.awayPossessionComplete = true;
      worker.awayTeamHasPossessedInOT = true;
    }

    // Both teams have had possession - sudden death applies
    if (otState.homeHasPossessed && otState.awayHasPossessed) {
      otState.isOver = true;
      otState.winner = scoringTeam;
      worker.isCompleted = true;
      return true;
    }

    // First possession FG - other team gets one possession
    return false;
  }

  /**
   * Update overtime possession when a drive ends (turnover, punt, etc.)
   */
  private updateOvertimePossession(worker: import('./types').BackgroundGameWorker): void {
    if (!worker.isOvertime || !worker.overtimeState) {
      return;
    }

    const otState = worker.overtimeState;

    // Mark first possession as complete if it wasn't already
    if (!otState.firstPossessionComplete) {
      otState.firstPossessionComplete = true;
    }

    // Switch possession using the overtime module
    const newPossession = switchPossession(otState);

    // Update legacy possession tracking
    if (newPossession === 'home') {
      worker.homeTeamHasPossessedInOT = true;
    } else {
      worker.awayTeamHasPossessedInOT = true;
    }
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
    // [GR-ENGINE-0] Skill plays (run/pass and variants) transition through the
    // shared GameState so live/background games obey the exact same rules as
    // MatchEngine. Special teams and the legacy fallback keep the dedicated
    // paths below.
    const sharedOutcome = playResult.sharedOutcome;
    if (sharedOutcome !== undefined) {
      if (sharedOutcome.playType === 'field_goal') {
        await this.applyFieldGoalTransition(db, worker, sharedOutcome, scoringTeam);
      } else {
        await this.applySkillPlayTransition(db, worker, sharedOutcome);
      }
      return;
    }

    const isTurnover =
      playResult.result === 'turnover' ||
      playResult.result === 'interception' ||
      playResult.result === 'fumble';

    if (isTurnover) {
      // Record possession for the team that gained possession (opponent of the team that lost it)
      const newPossessionTeamId =
        worker.possession === 'home' ? worker.awayTeamId : worker.homeTeamId;
      recordPossession(worker, newPossessionTeamId);

      // Update overtime possession tracking
      this.updateOvertimePossession(worker);

      worker.possession = worker.possession === 'home' ? 'away' : 'home';
      worker.down = 1;
      worker.distance = 10;
      worker.yardLine = 20;
    } else if (playResult.result === 'touchdown') {
      await this.scoreTouchdown(db, worker, scoringTeam);
    } else if (playResult.result === 'return_touchdown') {
      // A punt run back for a touchdown: the receiving team scores and converts.
      const returningTeam = worker.possession === 'home' ? 'away' : 'home';
      recordPossession(worker, returningTeam === 'home' ? worker.homeTeamId : worker.awayTeamId);
      this.updateOvertimePossession(worker);
      worker.possession = returningTeam;
      await this.scoreTouchdown(db, worker, returningTeam);
    } else if (playResult.result === 'field_goal') {
      // Field goal completed, execute kickoff
      this.handleScoringPlay(worker, scoringTeam, SCORING.FIELD_GOAL);

      // Check if this field goal ends the game in overtime
      if (this.checkOvertimeGameOver(worker, 'field_goal', scoringTeam)) {
        await this.completeGame(worker.gameId, {
          home: worker.homeScore,
          away: worker.awayScore,
        });
        return;
      }

      await this.executeKickoffAfterScore(db, worker, scoringTeam);
    } else if (playResult.result === 'punt') {
      // Punt - possession changes to other team
      // Record possession for the receiving team (team that will have the ball after punt)
      const newPossessionTeamId =
        worker.possession === 'home' ? worker.awayTeamId : worker.homeTeamId;
      recordPossession(worker, newPossessionTeamId);

      // Update overtime possession tracking
      this.updateOvertimePossession(worker);

      worker.possession = worker.possession === 'home' ? 'away' : 'home';
      worker.down = 1;
      worker.distance = 10;
      // [GR-ENGINE-0] Hand the ball over at the receiving team's own-relative
      // spot computed by the shared resolvePunt (carried on nextYardLine), not
      // the kicking team's old field position.
      if (playResult.nextYardLine !== undefined) {
        worker.yardLine = playResult.nextYardLine;
      }
    } else if (playResult.yards >= worker.distance) {
      // First down
      worker.down = 1;
      worker.distance = 10;
      if (playResult.result !== 'touchdown') {
        worker.yardLine = Math.min(100, worker.yardLine + playResult.yards);
      }
    } else if (worker.down >= 4) {
      // Turnover on downs — a 4th-down play that didn't convert and did not
      // otherwise change possession (failed go-for-it, missed field goal).
      // Hand the ball to the opponent at the spot, from their perspective.
      const spot = Math.min(100, Math.max(0, worker.yardLine + playResult.yards));
      const newPossessionTeamId =
        worker.possession === 'home' ? worker.awayTeamId : worker.homeTeamId;
      recordPossession(worker, newPossessionTeamId);
      this.updateOvertimePossession(worker);
      worker.possession = worker.possession === 'home' ? 'away' : 'home';
      worker.down = 1;
      worker.distance = 10;
      worker.yardLine = Math.min(99, Math.max(1, 100 - spot));
    } else {
      // Didn't get first down
      worker.down++;
      worker.distance -= playResult.yards;
      if (playResult.result !== 'touchdown') {
        worker.yardLine = Math.min(100, worker.yardLine + playResult.yards);
      }
    }

    // Handle safety (points for the defending team)
    if (playResult.result === 'safety') {
      // The team in possession was tackled in its own end zone: 2 points to the
      // defense, then a free kick from the conceding team to the scoring team.
      const concedingTeam = worker.possession;
      const scoringDefense: 'home' | 'away' = concedingTeam === 'home' ? 'away' : 'home';

      if (scoringDefense === 'home') {
        worker.homeScore += SCORING.SAFETY;
      } else {
        worker.awayScore += SCORING.SAFETY;
      }
      worker.lastScoringTeam = scoringDefense;

      // [GR-ENGINE-0] Free kick uses the same shared kickoff resolver, so the
      // receiving team's field position is own-relative like everywhere else.
      if (db) {
        await this.applyKickoff(db, worker, concedingTeam, scoringDefense, {
          time: this.formatTime(worker.timeRemaining),
        });
      }
    }

    // Check for turnover on downs
    if (worker.down > 4) {
      // Record possession for the team that gains possession (opponent)
      const newPossessionTeamId =
        worker.possession === 'home' ? worker.awayTeamId : worker.homeTeamId;
      recordPossession(worker, newPossessionTeamId);

      // Update overtime possession tracking
      this.updateOvertimePossession(worker);

      worker.possession = worker.possession === 'home' ? 'away' : 'home';
      worker.down = 1;
      worker.distance = 10;
      worker.yardLine = 20;
    }
  }

  /**
   * [GR-ENGINE-0] Applies a shared-engine skill-play outcome to the worker via
   * the shared `GameState` (down/distance/turnovers/touchdowns/field position),
   * then runs the worker-owned follow-ups the shared state does not: the extra
   * point + kickoff after a touchdown, the free kick after a safety, and
   * possession bookkeeping after a change of possession.
   */
  private async applySkillPlayTransition(
    db: ReturnType<typeof getDatabase>,
    worker: import('./types').BackgroundGameWorker,
    outcome: import('@endzone/shared/types/simulation').PlayOutcome
  ): Promise<void> {
    const transition = applySkillOutcome(worker, outcome);

    switch (transition.kind) {
      case 'touchdown': {
        // The scorer has the ball: the offense, or the defense that returned a takeaway.
        const scoringTeam = worker.possession;
        worker.lastScoringTeam = scoringTeam;
        // The shared engine already credited the 6 points; the extra point and
        // kickoff are modeled here.
        if (this.checkOvertimeGameOver(worker, 'touchdown', scoringTeam)) {
          await this.completeGame(worker.gameId, {
            home: worker.homeScore,
            away: worker.awayScore,
          });
          return;
        }
        await this.executeExtraPoint(worker, scoringTeam);
        await this.executeKickoffAfterScore(db, worker, scoringTeam);
        return;
      }
      case 'safety': {
        // Adapter left the worker untouched: the offense (still in possession)
        // conceded 2 points and free-kicks to the defense.
        const concedingTeam = worker.possession;
        const scoringDefense: 'home' | 'away' = concedingTeam === 'home' ? 'away' : 'home';
        if (scoringDefense === 'home') {
          worker.homeScore += SCORING.SAFETY;
        } else {
          worker.awayScore += SCORING.SAFETY;
        }
        worker.lastScoringTeam = scoringDefense;
        if (db) {
          await this.applyKickoff(db, worker, concedingTeam, scoringDefense, {
            time: this.formatTime(worker.timeRemaining),
          });
        }
        return;
      }
      case 'turnover': {
        // Possession + field position already flipped by the shared engine;
        // record the new drive and advance overtime tracking.
        const newPossessionTeamId =
          worker.possession === 'home' ? worker.homeTeamId : worker.awayTeamId;
        recordPossession(worker, newPossessionTeamId);
        this.updateOvertimePossession(worker);
        return;
      }
      default:
        // first_down / next_down — down & distance already applied.
        return;
    }
  }

  /**
   * [GR-ENGINE-0] Applies a shared-engine field-goal outcome to the worker via
   * the shared `GameState.handleFieldGoal`. A made kick scores 3 (already
   * credited by the shared state) and kicks off; a miss is a turnover on downs
   * the shared state already applied, so only possession bookkeeping remains.
   */
  private async applyFieldGoalTransition(
    db: ReturnType<typeof getDatabase>,
    worker: import('./types').BackgroundGameWorker,
    outcome: import('@endzone/shared/types/simulation').PlayOutcome,
    scoringTeam: 'home' | 'away'
  ): Promise<void> {
    const made = applyFieldGoalOutcome(worker, outcome);

    if (made) {
      worker.lastScoringTeam = scoringTeam;
      if (this.checkOvertimeGameOver(worker, 'field_goal', scoringTeam)) {
        await this.completeGame(worker.gameId, {
          home: worker.homeScore,
          away: worker.awayScore,
        });
        return;
      }
      await this.executeKickoffAfterScore(db, worker, scoringTeam);
      return;
    }

    // Missed: the shared engine already flipped possession + field position.
    const newPossessionTeamId =
      worker.possession === 'home' ? worker.homeTeamId : worker.awayTeamId;
    recordPossession(worker, newPossessionTeamId);
    this.updateOvertimePossession(worker);
  }

  /**
   * Handle scoring play (update score)
   */
  /**
   * Scores a touchdown for the team with the ball, then the extra point and the kickoff, or
   * ends the game when the touchdown wins it in overtime.
   */
  private async scoreTouchdown(
    db: ReturnType<typeof getDatabase>,
    worker: import('./types').BackgroundGameWorker,
    scoringTeam: 'home' | 'away'
  ): Promise<void> {
    this.handleScoringPlay(worker, scoringTeam, SCORING.TOUCHDOWN);

    if (this.checkOvertimeGameOver(worker, 'touchdown', scoringTeam)) {
      await this.completeGame(worker.gameId, {
        home: worker.homeScore,
        away: worker.awayScore,
      });
      return;
    }

    await this.executeExtraPoint(worker, scoringTeam);
    await this.executeKickoffAfterScore(db, worker, scoringTeam);
  }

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
   * Executes the try after a touchdown: a two-point conversion when NFL coaches would go for
   * two, an extra point otherwise.
   */
  private async executeExtraPoint(
    worker: import('./types').BackgroundGameWorker,
    scoringTeam: 'home' | 'away'
  ): Promise<void> {
    const db = getDatabase();
    if (db === undefined || db === null) return;

    const dbNonNull = db;

    const lead =
      scoringTeam === 'home'
        ? worker.homeScore - worker.awayScore
        : worker.awayScore - worker.homeScore;
    if (worker.rng !== undefined && goesForTwo(worker.rng, lead, worker.quarter)) {
      await this.executeTwoPointConversion(dbNonNull, worker, scoringTeam);
      return;
    }

    // [GR-ENGINE-0] Decide the extra point through the shared engine (kicker
    // rating), falling back to the flat NFL rate only when rosters aren't wired.
    const xpOutcome = resolveExtraPointViaSharedEngine(worker);
    const fallback = xpOutcome === null ? fallbackExtraPoint(worker.rng) : null;
    const xpSuccess = xpOutcome?.result === 'extra_point_good' || fallback?.good === true;
    const missSide = xpOutcome?.missSide ?? fallback?.missSide;
    if (xpSuccess) {
      if (scoringTeam === 'home') {
        worker.homeScore += SCORING.EXTRA_POINT;
      } else {
        worker.awayScore += SCORING.EXTRA_POINT;
      }
    }

    const teamAbbr =
      scoringTeam === 'home'
        ? (worker.homeTeamAbbreviation ?? 'Home')
        : (worker.awayTeamAbbreviation ?? 'Away');
    const kicker =
      xpOutcome === null
        ? undefined
        : specialTeamsPlayer(
            scoringTeam === 'home' ? worker.sharedHomeRoster : worker.sharedAwayRoster,
            'k'
          );
    const kickedBy = kicker?.lastName ?? teamAbbr;
    const xpDescription = xpSuccess
      ? `${kickedBy} extra point is GOOD!`
      : `${kickedBy} extra point is NO GOOD!`;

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
      playerId: kicker?.id ?? null,
      description: xpDescription,
      teamId: scoringTeam === 'home' ? worker.homeTeamId : worker.awayTeamId,
      isScoring: xpSuccess,
    });
    worker.followUps?.push({
      playType: 'extra_point',
      result: xpSuccess ? 'extra_point_good' : 'extra_point_missed',
      description: xpDescription,
      team: scoringTeam,
      points: xpSuccess ? SCORING.EXTRA_POINT : 0,
      ...(xpSuccess ? { scoringTeam } : {}),
      highlight: null,
      quarter: worker.quarter,
      path: extraPointPathOf(xpSuccess ? undefined : missSide),
    });
  }

  private async executeTwoPointConversion(
    db: NonNullable<ReturnType<typeof getDatabase>>,
    worker: import('./types').BackgroundGameWorker,
    scoringTeam: 'home' | 'away'
  ): Promise<void> {
    const outcome = resolveTwoPointViaSharedEngine(worker);
    const good =
      outcome !== null
        ? outcome.result === 'two_point_good'
        : worker.rng!.rollSuccess(NFL_SCORING.TWO_POINT_SUCCESS_RATE);
    if (good) {
      if (scoringTeam === 'home') {
        worker.homeScore += SCORING.TWO_POINT_CONVERSION;
      } else {
        worker.awayScore += SCORING.TWO_POINT_CONVERSION;
      }
    }

    const teamAbbr =
      scoringTeam === 'home'
        ? (worker.homeTeamAbbreviation ?? 'Home')
        : (worker.awayTeamAbbreviation ?? 'Away');
    await db.insert(plays).values({
      id: uuidv4(),
      gameId: worker.gameId,
      quarter: worker.quarter,
      time: this.formatTime(worker.timeRemaining),
      down: 0,
      distance: 2,
      yardLine: 98,
      playType: 'two_point_conversion',
      result: good ? 'two_point_good' : 'two_point_failed',
      yardsGained: 0,
      playerId: null,
      description: `${teamAbbr} two-point conversion ${good ? 'is GOOD!' : 'is NO GOOD!'}`,
      teamId: scoringTeam === 'home' ? worker.homeTeamId : worker.awayTeamId,
      isScoring: good,
    });
    const twoPointHighlight = followUpHighlight(worker, 'two_point', good);
    rememberHighlight(
      worker,
      twoPointHighlight,
      scoringTeam,
      this.formatTime(worker.timeRemaining)
    );
    worker.followUps?.push({
      playType: 'two_point_conversion',
      result: good ? 'two_point_good' : 'two_point_failed',
      description: `${teamAbbr} two-point conversion ${good ? 'is GOOD!' : 'is NO GOOD!'}`,
      team: scoringTeam,
      points: good ? SCORING.TWO_POINT_CONVERSION : 0,
      ...(good ? { scoringTeam } : {}),
      highlight: twoPointHighlight,
      quarter: worker.quarter,
      path: twoPointPathOf(good),
    });
  }

  /**
   * Execute kickoff after a score (touchdown or field goal).
   * The scoring team kicks off; the other team receives.
   */
  private async executeKickoffAfterScore(
    db: ReturnType<typeof getDatabase>,
    worker: import('./types').BackgroundGameWorker,
    scoringTeam: 'home' | 'away'
  ): Promise<void> {
    if (!db) throw new Error('Database not available');

    // A score as time runs out ends the half or the game with no kickoff; one at the end of the
    // 1st or 3rd quarter kicks off to open the next.
    if (worker.timeRemaining <= 0) {
      if (worker.quarter === 2 || worker.quarter >= 4) return;
      await this.handleEndOfQuarter(db, worker);
    }

    const kickingTeam = scoringTeam;
    const receivingTeam = scoringTeam === 'home' ? 'away' : 'home';

    await this.applyKickoff(db, worker, kickingTeam, receivingTeam, {
      time: this.formatTime(worker.timeRemaining),
    });
  }

  /**
   * Handle end of quarter transitions for quarters 1-3.
   *
   * [GR-ENGINE-0] The quarter/clock advance uses the SAME shared
   * `handleEndOfQuarter` rule as MatchEngine: a drive carries seamlessly across
   * Q1→Q2 and Q3→Q4 (no kickoff, like real NFL), and only the start of the 2nd
   * half kicks off — to the team that kicked the opening kickoff. (Q4 end / OT
   * is handled by the caller.)
   */
  private async handleEndOfQuarter(
    db: ReturnType<typeof getDatabase>,
    worker: import('./types').BackgroundGameWorker
  ): Promise<void> {
    if (worker.timeRemaining > 0 || worker.quarter >= 4) return;

    creditQuarterPoints(worker);
    const transition = advanceQuarterViaSharedClock(worker);

    if (transition === 'halftime') {
      resetTimeouts(worker, TIMEOUTS.PER_HALF);
      const receivingTeam =
        worker.secondHalfReceiver ?? (worker.possession === 'home' ? 'away' : 'home');
      const kickingTeam = receivingTeam === 'home' ? 'away' : 'home';
      if (db) {
        await this.applyKickoff(db, worker, kickingTeam, receivingTeam, {
          time: this.formatTime(worker.timeRemaining),
        });
      }
    }
    // Q1→Q2 and Q3→Q4: the same drive continues — no kickoff, no reset.
  }

  /**
   * Save play to database
   */
  private async savePlayToDatabase(
    db: ReturnType<typeof getDatabase>,
    worker: import('./types').BackgroundGameWorker,
    playType: string,
    playResult: import('./types').PlayResult,
    safety = false
  ): Promise<void> {
    if (!db) throw new Error('Database not available');

    const isScoring = playResult.points > 0 || safety;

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
      secondaryPlayerId: playResult.receiverId ?? null,
      defensivePlayerId: playResult.defensivePlayerId ?? null,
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
   * Complete game: marks it finished, updates both teams' season records and
   * aggregates player stats from the saved plays. Idempotent (finalizeGame
   * skips games already completed).
   */
  private async completeGame(
    gameId: string,
    finalScore?: { home: number; away: number }
  ): Promise<void> {
    try {
      await finalizeGame(gameId, finalScore);
    } catch (error) {
      console.error(`[BackgroundSim] Error finalizing game ${gameId}:`, error);
    }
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
   * Format field position for display (e.g., "Own 25" or "Opp 25"), from the offense's side:
   * the worker's yard line is the offense's own, 0 its goal line and 100 the other.
   */
  private formatFieldPosition(yardLine: number): string {
    if (yardLine === 50) return 'Midfield';
    return yardLine < 50 ? `Own ${yardLine}` : `Opp ${100 - yardLine}`;
  }

  /**
   * Start overtime period
   * NFL overtime rules (post-2017):
   * - Both teams get at least one possession (unless first team scores TD)
   * - If tied after both possessions, sudden death
   * - Coin toss determines who receives
   */
  private async startOvertime(
    db: ReturnType<typeof getDatabase>,
    worker: import('./types').BackgroundGameWorker
  ): Promise<void> {
    if (!db) throw new Error('Database not available');

    const dbNonNull = db!;

    // Update worker for overtime
    worker.overtimeNumber++;
    worker.isOvertime = true;
    creditQuarterPoints(worker);
    worker.quarter = 4 + worker.overtimeNumber; // OT1 = Q5, OT2 = Q6, etc.
    worker.timeRemaining = OVERTIME.PERIOD_LENGTH * 60;
    resetTimeouts(worker, TIMEOUTS.OVERTIME);

    // Overtime coin toss using the worker's seeded RNG (deterministic replay)
    const coinTossResult = simulateOvertimeCoinToss(worker.rng);
    const coinTossWinner = coinTossResult.winner; // 'home' or 'away'

    // Determine receiving team based on coin toss choice
    const receivingTeam: 'home' | 'away' =
      coinTossResult.choice === 'receive'
        ? coinTossWinner
        : coinTossWinner === 'home'
          ? 'away'
          : 'home';
    const kickingTeam: 'home' | 'away' = receivingTeam === 'home' ? 'away' : 'home';

    const winnerName =
      coinTossWinner === 'home'
        ? worker.homeTeamAbbreviation || 'Home'
        : worker.awayTeamAbbreviation || 'Away';

    // Initialize overtime state using the NFL overtime rules module
    worker.overtimeConfig = {
      isPostseason: false, // TODO: Determine from game data
      maxPeriods: 1, // Regular season: 1 OT period
    };

    worker.overtimeState = createOvertimeState(
      worker.homeScore,
      worker.awayScore,
      coinTossWinner,
      coinTossResult.choice,
      worker.overtimeConfig
    );

    // Reset legacy possession tracking for backward compatibility
    worker.homeTeamHasPossessedInOT = false;
    worker.awayTeamHasPossessedInOT = false;

    // Overtime kickoff — same shared resolver as every other kickoff, with a
    // more descriptive coin-toss line.
    const otDescription = `OVERTIME: ${winnerName} won the coin toss and ${
      coinTossResult.choice === 'receive' ? 'will receive' : 'deferred'
    }. Kickoff to ${
      receivingTeam === 'home'
        ? worker.homeTeamAbbreviation || 'Home'
        : worker.awayTeamAbbreviation || 'Away'
    }.`;

    await this.applyKickoff(dbNonNull, worker, kickingTeam, receivingTeam, {
      time: this.formatTime(worker.timeRemaining),
      description: otDescription,
    });
  }

  /**
   * Format live play response for API
   */
  private formatLivePlayResponse(
    worker: import('./types').BackgroundGameWorker,
    playResponse: LivePlayView,
    followUps: FollowUpPlayView[]
  ): {
    play: LivePlayView;
    followUps: FollowUpPlayView[];
    gameState: LiveGameStateView;
    week: WeekScoreboardGame[];
    nextDown: {
      down: number;
      distance: number;
      yardLine: number;
      possession: 'home' | 'away';
      fieldPosition?: string;
    };
  } {
    const fieldPosition = this.formatFieldPosition(worker.yardLine);

    return {
      play: playResponse,
      followUps,
      gameState: this.formatLiveGameState(worker),
      // The other games the play just synced, so the front need not poll for them
      week: this.getWeekScoreboard(worker.week).filter((game) => game.id !== worker.gameId),
      nextDown: {
        down: worker.down,
        distance: worker.distance,
        yardLine: worker.yardLine,
        possession: worker.possession,
        fieldPosition,
      },
    };
  }

  private formatLiveGameState(worker: BackgroundGameWorker): LiveGameStateView {
    return {
      homeScore: worker.homeScore,
      awayScore: worker.awayScore,
      quarter: worker.quarter,
      timeRemaining: this.formatTime(worker.timeRemaining),
      down: worker.down,
      distance: worker.distance,
      yardLine: worker.yardLine,
      possession: worker.possession,
      fieldPosition: this.formatFieldPosition(worker.yardLine),
      isCompleted: worker.isCompleted,
      homeTimeouts: timeoutsLeft(worker, 'home'),
      awayTimeouts: timeoutsLeft(worker, 'away'),
      ...quarterScores(worker),
    };
  }

  /**
   * Load players for a worker (QB, RBs, WRs, Kicker)
   * This is needed for realistic play execution with proper player selection
   */
  private async loadPlayersForWorker(
    db: ReturnType<typeof getDatabase>,
    worker: import('./types').BackgroundGameWorker
  ): Promise<void> {
    if (!db) return;

    try {
      // Get all active players for both teams
      const homePlayers = await db
        .select()
        .from(players)
        .where(and(eq(players.teamId, worker.homeTeamId), eq(players.status, 'active')));

      const awayPlayers = await db
        .select()
        .from(players)
        .where(and(eq(players.teamId, worker.awayTeamId), eq(players.status, 'active')));

      // Filter by position and create name map
      const homeQBs = homePlayers.filter((p) => p.position === 'QB');
      const homeRBs = homePlayers.filter((p) => p.position === 'RB' || p.position === 'FB');
      const homeWRs = homePlayers.filter((p) => p.position === 'WR' || p.position === 'TE');

      const awayQBs = awayPlayers.filter((p) => p.position === 'QB');
      const awayRBs = awayPlayers.filter((p) => p.position === 'RB' || p.position === 'FB');
      const awayWRs = awayPlayers.filter((p) => p.position === 'WR' || p.position === 'TE');

      // Select best QB by overall rating
      const homeQB =
        homeQBs.length > 0
          ? homeQBs.reduce((best, p) => (p.overallRating > (best?.overallRating || 0) ? p : best))
          : null;
      const awayQB =
        awayQBs.length > 0
          ? awayQBs.reduce((best, p) => (p.overallRating > (best?.overallRating || 0) ? p : best))
          : null;

      // Get top 5 RBs and WRs by overall rating
      const topHomeRBs = homeRBs
        .sort((a, b) => b.overallRating - a.overallRating)
        .slice(0, 5)
        .map((p) => p.id);
      const topHomeWRs = homeWRs
        .sort((a, b) => b.overallRating - a.overallRating)
        .slice(0, 5)
        .map((p) => p.id);
      const topAwayRBs = awayRBs
        .sort((a, b) => b.overallRating - a.overallRating)
        .slice(0, 5)
        .map((p) => p.id);
      const topAwayWRs = awayWRs
        .sort((a, b) => b.overallRating - a.overallRating)
        .slice(0, 5)
        .map((p) => p.id);

      // Create player name map and OVR map
      const allPlayers = [...homePlayers, ...awayPlayers];
      if (!worker.playerNames) worker.playerNames = new Map();
      if (!worker.playerOVRs) worker.playerOVRs = new Map();
      for (const player of allPlayers) {
        worker.playerNames.set(player.id, `${player.firstName} ${player.lastName}`);
        worker.playerOVRs.set(player.id, player.overallRating);
      }

      // Assign to worker (only if not undefined)
      if (homeQB?.id) worker.homeQB = homeQB.id;
      if (awayQB?.id) worker.awayQB = awayQB.id;
      worker.homeRBs = topHomeRBs;
      worker.awayRBs = topAwayRBs;
      worker.homeWRs = topHomeWRs;
      worker.awayWRs = topAwayWRs;

      // [GR-ENGINE-0] Wire the shared simulation engine so plays resolve
      // identically to MatchEngine. Uses the worker's seeded RNG for determinism.
      worker.sharedHomeRoster = await prepareTeamRoster(worker.homeTeamId);
      worker.sharedAwayRoster = await prepareTeamRoster(worker.awayTeamId);
      worker.sharedPlayGen = createPlayGenerator(worker.rng, ovrModifierService);
      worker.sharedModifiers = createGameModifiersGenerator(worker.rng).generate();
      await loadTeamAbbreviations(db, worker);
    } catch (error) {
      console.error(`[loadPlayersForWorker] Error loading players for ${worker.gameId}:`, error);
    }
  }

  /**
   * Stop all simulations
   * Stops all workers and clears all state
   */
  async stopAll(): Promise<void> {
    console.log('[BackgroundSim] Stopping all simulations');
    await this.workerOrchestrationService.stopAll();
  }
}
