/**
 * useGameEngine — the game-play runtime.
 *
 * This hook is the single source of truth for live game state during the
 * split-context cutover (Phase 04). It owns the ONE `useState` holding the
 * flat `GameEngineState`, the `stateRef` mirror, every timer/interval ref, all
 * internal effects, the play-execution loop, background-game polling, and all
 * 13 actions. The composing provider (Plan 04-05) slices the returned `state`
 * into the five memoized contexts; it holds no state of its own.
 *
 * PORTED VERBATIM from `GamePlayProvider` in `lib/gamePlay.tsx`. Every
 * `fetch()`, console log, timing constant and `setState` ordering is
 * unchanged — this is a MOVE, not a redesign. The monolith stays live until
 * the atomic cutover in Plan 04-07.
 *
 * ## Why one `useState` and not five
 *
 * The 13 actions read and write across slice boundaries inside a single
 * `setState` closure (`pauseGame` reads `currentWeek` while writing
 * `isPaused`; `submitDecision` reads `gameState` + `tacticalPrompt`;
 * `executePlayAsync` writes `gameState`, `plays`, both stat objects and
 * `tacticalPrompt` atomically). Splitting the store would change React's
 * update batching and the interleaving of those transitions — precisely the
 * gameplay regression this phase must avoid.
 *
 * ## Deviation from the 100-line hook limit (deliberate, scoped to this file)
 *
 * `docs/STYLE_GUIDE.md` caps hooks at 100 lines. This hook exceeds that. The
 * justification is specific to this file and is NOT a precedent: it is the
 * cohesive orchestration layer for interdependent state transitions whose
 * ordering is load-bearing for gameplay correctness. Every cohesive async
 * block that can move WITHOUT altering `setState` timing has been extracted to
 * siblings (`executePlayAsync.ts`, `engineActions.ts`, `aiDecisionMaker.ts`).
 * What remains is orchestration that cannot be split further without
 * behavioral risk. A finer decomposition is deferred to a future phase, once
 * the split has proven stable in production.
 */

import type { GameLevelsView } from '@endzone/league/services/teamAggressiveness/types';
import type { CoinTossResult, KickoffResult } from '@endzone/shared/types/ceremony';
import type {
  SimulationGameState,
  SimulationEvent,
  GamePhase,
} from '@endzone/shared/types/simulation';
import { useState, useCallback, useRef, useEffect, useMemo } from 'react';

import { catchUpLiveGame } from './catchUpLiveGame';
import { buildInitialTeamStats } from './engineActions';
import type { PrefetchedSnap } from './enginePlayContext';
import { initialState, type GameEngineState } from './engineState';
import { executePlayAsync as runPlayAsync } from './executePlayAsync';
import { finishedGameState, teamStatsFromBoxScore } from './finishedGame';
import { finishLiveGame } from './finishLiveGame';
import { isFourthDownDecision } from './fourthDownDecision';
import { applyServedKickoff, executeBackendKickoff } from './openingKickoff';
import { reopenedGameState } from './reopenedGame';
import { replayPause } from './replayLength';
import { scoreFromServer } from './scoreFromServer';
import type {
  FieldHighlight,
  GameActionsValue,
  GameInitialization,
  GamePlayStart,
  SimulationSpeed,
  TeamInfo,
} from './types';

import { trackEvent } from '@/lib/analytics/trackEvent';

export interface GameEngine {
  state: GameEngineState;
  actions: GameActionsValue;
}

export function useGameEngine(): GameEngine {
  const [state, setState] = useState<GameEngineState>(initialState);
  const playIntervalRef = useRef<NodeJS.Timeout | null>(null);
  // A replay the coach asked for keeps the next snap waiting until it ends
  const replayHoldRef = useRef(0);
  const playCountRef = useRef(0);
  // A ref, not state: a snap scheduled before the next render must already send the new number,
  // or the server answers it as a retry of the play before
  const snapRef = useRef<number | null>(null);
  // The play the server is running, so nothing else drives the live game at the same time
  const playInFlightRef = useRef<Promise<void>>(Promise.resolve());
  const prefetchRef = useRef<PrefetchedSnap | null>(null);
  const resyncRef = useRef(false);
  const resyncReadRef = useRef<Promise<boolean> | null>(null);
  // When the wait for the next snap began and the replay it covers, so a speed change keeps it
  const waitRef = useRef<{ startedAt: number; highlights: FieldHighlight[] } | null>(null);
  const playRunningRef = useRef(false);
  // Track current state for async access in executePlayAsync
  const stateRef = useRef(state);
  stateRef.current = state;
  // Track if background games have been resumed after kickoff

  // Debug: Log state changes
  useEffect(() => {
    console.log('[GamePlay] State changed:', {
      gameId: state.gameId,
      homeTeam: state.homeTeam?.name,
      awayTeam: state.awayTeam?.name,
      userTeamId: state.userTeamId,
      ceremonyPhase: state.ceremonyPhase,
      isLoading: state.isLoading,
    });
  }, [
    state.gameId,
    state.homeTeam,
    state.awayTeam,
    state.userTeamId,
    state.ceremonyPhase,
    state.isLoading,
  ]);

  // Diagnostic: this hook's local `plays` array starts empty on every
  // mount (initialState). If it's still empty by the time the game shows
  // real progress (quarter > 1 or a non-zero score), the local play log for
  // whatever happened before this mount is gone — the exact signature behind
  // a game whose saved play-by-play has a gap (see sim-data-integrity-findings
  // memory). This almost always means the page was reloaded/remounted
  // mid-game rather than the game genuinely starting from this point.
  useEffect(() => {
    if (!state.gameState || state.plays.length > 0 || state.openedFinished) return;
    const quarter = state.gameState.clock.quarter;
    const { score } = state.gameState;
    if (quarter > 1 || score.home > 0 || score.away > 0) {
      console.warn(
        '[GamePlay] ⚠️ Local play log is empty but the game already shows progress ' +
          `(quarter=${quarter}, score=${score.home}-${score.away}). This component likely ` +
          'just (re)mounted mid-game — any plays from before this point were never in this ' +
          "session's local state and, if the backend did not persist them in real time, " +
          'will be missing from the saved game.'
      );
    }
  }, [state.gameState, state.plays.length, state.openedFinished]);

  // Debug: Log ceremonyPhase specifically
  useEffect(() => {
    console.log(
      '[GamePlay] ceremonyPhase changed to:',
      state.ceremonyPhase,
      '| homeTeam:',
      state.homeTeam?.name,
      '| userTeamId:',
      state.userTeamId
    );
  }, [state.ceremonyPhase, state.homeTeam?.name, state.userTeamId]);

  /**
   * Get delay based on simulation speed
   */
  const getPlayDelay = useCallback((speed: SimulationSpeed): number => {
    switch (speed) {
      case 'instant':
        return 0;
      case 'fast':
        return 500;
      case 'normal':
        return 500; // Fallback to fast if normal is somehow used
      case 'detailed':
        return 4000;
      default:
        return 500; // Default to fast
    }
  }, []);

  /**
   * Initialize a new game
   *
   * The game page reads what the game starts from on the server; the
   * `setState` sequencing stays here because its ordering relative to the ref
   * resets below is load-bearing.
   */
  const initializeGame = useCallback(
    async (
      gameId: string,
      homeTeam: TeamInfo,
      awayTeam: TeamInfo,
      userTeamId: string | null,
      initialization: GameInitialization
    ): Promise<void> => {
      console.log('[GamePlay] Initializing game:', {
        gameId,
        homeTeam: homeTeam.name,
        awayTeam: awayTeam.name,
        userTeamId,
      });
      setState((prev) => ({ ...prev, isLoading: true, error: null }));

      try {
        const { weekGames, currentWeek, finishedGame, liveGame } = initialization;

        if (finishedGame) {
          setState({
            ...initialState,
            gameId,
            homeTeam,
            awayTeam,
            userTeamId,
            ...finishedGameState(gameId, homeTeam, awayTeam, finishedGame),
            backgroundGames: weekGames,
            currentWeek,
            openedFinished: true,
          });
          return;
        }

        // Initialize team stats (game state will be created after coin toss)
        const initialHomeStats = buildInitialTeamStats(homeTeam.id, gameId);
        const initialAwayStats = buildInitialTeamStats(awayTeam.id, gameId);

        // Set initial state without coin toss result or game state
        // These will be created when user makes coin toss choices
        console.log('[GamePlay] Setting state with:', {
          gameId,
          homeTeamName: homeTeam?.name,
          awayTeamName: awayTeam?.name,
          userTeamId,
        });

        setState({
          ...initialState,
          gameId,
          gameState: null, // Will be created after coin toss
          homeTeam,
          awayTeam,
          userTeamId,
          homeTeamStats: initialHomeStats,
          awayTeamStats: initialAwayStats,
          coinTossResult: null, // Will be created after user chooses
          backgroundGames: weekGames,
          currentWeek,
          ceremonyPhase: 'coin_toss', // Start with coin toss
          isLoading: false,
          ...(liveGame ? reopenedGameState(gameId, homeTeam, awayTeam, liveGame, weekGames) : {}),
        });

        playCountRef.current = 0;
        snapRef.current = liveGame?.nextSnap ?? 0;
        prefetchRef.current = null;
        resyncRef.current = false;
        console.log('[GamePlay] Game initialized, waiting for coin toss', {
          gameId,
          ceremonyPhase: 'coin_toss',
          backgroundGames: weekGames.length,
          currentWeek,
          isLoading: false,
        });
      } catch (error) {
        console.error('[GamePlay] Error initializing game:', error);
        setState((prev) => ({
          ...prev,
          isLoading: false,
          error: error instanceof Error ? error.message : 'Failed to initialize game',
        }));
      }
    },
    []
  );

  /**
   * Handle coin toss choices from user
   */
  const handleCoinTossChoices = useCallback(
    (choices: {
      userCall: 'heads' | 'tails' | null;
      actualResult: 'heads' | 'tails' | null;
      userWonToss: boolean;
      decision: 'receive' | 'defer';
    }) => {
      console.log('[GamePlay] handleCoinTossChoices called with choices:', choices);

      // Safety check: if essential game data is missing, attempt to recover
      // Note: userTeamId can be null (spectator mode) - that's OK
      setState((prev) => {
        if (prev.gameId == null || !prev.homeTeam || !prev.awayTeam) {
          console.error('[GamePlay] Cannot create coin toss result: missing game data. State:', {
            gameId: prev.gameId,
            homeTeam: prev.homeTeam?.name,
            awayTeam: prev.awayTeam?.name,
            userTeamId: prev.userTeamId,
          });
          console.log('[GamePlay] Attempting to recover by reinitializing...');
          return prev;
        }

        const { homeTeam, awayTeam, userTeamId, gameId } = prev;

        // Determine which team won the toss
        // In spectator mode (userTeamId is null), the coin toss modal has the away team call it
        const userIsHome = userTeamId === homeTeam.id;
        const homeWinsToss = userIsHome ? choices.userWonToss : !choices.userWonToss;
        const winningTeamId = homeWinsToss ? homeTeam.id : awayTeam.id;

        // Determine who receives based on the winner's decision
        const winnerReceives = choices.decision === 'receive';
        const homeReceivesFirst = homeWinsToss ? winnerReceives : !winnerReceives;

        const receivingTeamId = homeReceivesFirst ? homeTeam.id : awayTeam.id;
        const kickingTeamId = homeReceivesFirst ? awayTeam.id : homeTeam.id;
        const initialPossessionTeamId = receivingTeamId;

        // Create coin toss result
        const coinTossResult: CoinTossResult = {
          winningTeamId,
          homeWins: homeWinsToss,
          decision: choices.decision,
          receivingTeamId,
          kickingTeamId,
        };

        // Create initial game state now that we have the coin toss result
        const initialGameState: SimulationGameState = {
          gameId,
          homeTeamId: homeTeam.id,
          awayTeamId: awayTeam.id,
          phase: 'pre_game',
          clock: {
            quarter: 1,
            timeRemaining: 900, // 15 minutes
            playClockRemaining: 40,
            isRunning: false,
          },
          score: {
            home: 0,
            away: 0,
            homeByQuarter: [0, 0, 0, 0, 0],
            awayByQuarter: [0, 0, 0, 0, 0],
          },
          possession: {
            teamId: initialPossessionTeamId,
            isHome: homeReceivesFirst,
            driveNumber: 1,
            drivePlays: 0,
            driveYards: 0,
            driveStartTime: 900,
            driveStartYardLine: 25,
          },
          downAndDistance: {
            down: 1,
            distance: 10,
            lineOfScrimmage: 25,
            firstDownMarker: 35,
          },
          isKickoff: true,
          receivingTeamId,
          homeTimeouts: 3,
          awayTimeouts: 3,
          homeChallenges: 2,
          awayChallenges: 2,
        };

        console.log('[GamePlay] Coin toss result created', {
          choices,
          coinTossResult,
          homeReceivesFirst,
        });

        return {
          ...prev,
          coinTossResult,
          gameState: initialGameState,
        };
      });
    },
    []
  );

  /**
   * Execute a single play via backend API (async version).
   *
   * The resolution loop itself lives in `executePlayAsync.ts`; this wrapper
   * only supplies the engine context (setState + refs) so the extraction is a
   * pure move behind the same call site.
   */
  const executePlayAsync = useCallback(async () => {
    const play = runPlayAsync({
      setState,
      stateRef,
      playIntervalRef,
      playCountRef,
      snapRef,
      prefetchRef,
      resyncRef,
    });
    playInFlightRef.current = play.then(
      () => undefined,
      () => undefined
    );
    return play;
  }, []);

  // One play at a time: a snap asked for while a play is in flight does nothing, since that play
  // schedules the next one when it ends
  const snap = useCallback(() => {
    if (playRunningRef.current) return null;
    playRunningRef.current = true;
    return executePlayAsync().finally(() => {
      playRunningRef.current = false;
    });
  }, [executePlayAsync]);

  /**
   * Schedule next play (recursive scheduling for async execution)
   */
  const scheduleNextPlay = useCallback(
    (lastHighlights?: FieldHighlight[], waitStartedAt = Date.now()) => {
      const currentState = stateRef.current;

      // Only a started game that is not paused, waiting on a decision or over waits for a snap
      if (
        !currentState.isPlaying ||
        currentState.ceremonyPhase !== 'none' ||
        currentState.isPaused ||
        currentState.isAwaitingDecision ||
        currentState.gameState?.phase === 'game_over'
      ) {
        return;
      }

      const { gameId, homeTeam, awayTeam } = currentState;
      if (resyncRef.current && gameId !== null && homeTeam && awayTeam) {
        // The refused game is read before the wait, so its continue waits once; a second continue
        // during the read joins it, since an older answer arriving last would rewind the game
        resyncReadRef.current ??= catchUpLiveGame(
          { setState, snapRef, prefetchRef, resyncRef },
          { gameId, homeTeam, awayTeam },
          'playing'
        ).finally(() => {
          resyncReadRef.current = null;
        });
        void resyncReadRef.current.then((caughtUp) => caughtUp && scheduleNextPlay(lastHighlights));
        return;
      }

      const highlights = lastHighlights ?? currentState.fieldHighlights;
      waitRef.current = { startedAt: waitStartedAt, highlights };
      const delay = Math.max(
        0,
        waitStartedAt +
          getPlayDelay(currentState.speed) +
          replayPause(currentState.speed, highlights) -
          Date.now()
      );

      const run = () => {
        const held = replayHoldRef.current - Date.now();
        if (held > 0) {
          playIntervalRef.current = setTimeout(run, held) as unknown as NodeJS.Timeout;
          return;
        }
        snap()
          ?.then((highlights) => scheduleNextPlay(highlights))
          .catch((err) => console.error('[GamePlay] executePlayAsync:', err));
      };

      if (playIntervalRef.current) clearTimeout(playIntervalRef.current);
      if (delay > 0) {
        playIntervalRef.current = setTimeout(run, delay) as unknown as NodeJS.Timeout;
      } else {
        // Instant mode, or a speed change after the new wait already ran out
        run();
      }
    },
    [snap, getPlayDelay]
  );

  /**
   * Start the game simulation (shows coin toss modal first)
   */
  const startGame = useCallback(() => {
    console.log('[GamePlay] startGame called - showing coin toss');
    setState((prev) => {
      // Allow starting game even if gameState is null (initial state before coin toss)
      // gameState will be created after coin toss is complete
      if (prev.gameId == null || !prev.homeTeam || !prev.awayTeam) {
        console.error('[GamePlay] Cannot start game - missing team data:', {
          gameId: prev.gameId,
          homeTeam: prev.homeTeam?.name,
          awayTeam: prev.awayTeam?.name,
        });
        return prev;
      }

      // Show the coin toss modal
      return {
        ...prev,
        ceremonyPhase: 'coin_toss',
      };
    });
  }, []);

  /**
   * Proceed from coin toss to kickoff
   */
  const proceedToKickoff = useCallback(() => {
    console.log('[GamePlay] proceedToKickoff called');
    const { gameId, homeTeam, coinTossResult } = stateRef.current;
    const receivingTeam = coinTossResult?.receivingTeamId === homeTeam?.id ? 'home' : 'away';
    void (
      gameId != null
        ? executeBackendKickoff(gameId, receivingTeam, snapRef.current)
        : Promise.resolve(null)
    ).then((served) => {
      if (served) {
        snapRef.current = served.nextSnap ?? null;
        setState((prev) => applyServedKickoff(prev, served));
        return;
      }
      drawLocalKickoff();
    });
  }, []);

  // Without the server, the ceremony draws its own kickoff so the game can still start.
  const drawLocalKickoff = () => {
    setState((prev) => {
      if (!prev.gameState || !prev.homeTeam || !prev.awayTeam || !prev.coinTossResult) {
        return prev;
      }

      // Generate kickoff result - NFL realistic simulation
      // Kickoff from 35-yard line, ball travels 55-75 yards
      const kickDistance = 55 + Math.floor(Math.random() * 20); // 55-75 yards

      // Ball caught at: 100 - 35 (kickoff) - kickDistance = 65 - kickDistance
      // For 55 yard kick: lands at 10 yard line
      // For 65 yard kick: lands at 0 yard line (end zone)
      // For 75 yard kick: lands at -10 (deep in end zone)
      const ballCaughtAt = 65 - kickDistance;

      // Touchback probability based on where ball lands
      let isTouchback = false;
      if (ballCaughtAt < -5) {
        isTouchback = Math.random() < 0.9; // 90% touchback on very deep kicks
      } else if (ballCaughtAt <= 0) {
        isTouchback = Math.random() < 0.65; // 65% touchback in end zone
      } else if (ballCaughtAt < 5) {
        isTouchback = Math.random() < 0.2; // 20% can still take touchback near goal line
      }

      // Return yards (15-40 yards on good returns, average ~22 in NFL)
      const returnYards = isTouchback ? 0 : 15 + Math.floor(Math.random() * 25); // 15-40 yard return

      // Starting position after return
      const catchPoint = Math.max(0, ballCaughtAt);
      const startingYardLine = isTouchback ? 25 : Math.min(50, catchPoint + returnYards);

      const kickoffResult: KickoffResult = {
        kickingTeamId: prev.coinTossResult.kickingTeamId,
        receivingTeamId: prev.coinTossResult.receivingTeamId,
        kickDistance,
        ballCaughtAt,
        returnYards,
        startingYardLine,
        isTouchback,
      };

      // Create kickoff event
      const kickingTeam =
        prev.coinTossResult.kickingTeamId === prev.homeTeam.id ? prev.homeTeam : prev.awayTeam;
      const receivingTeam =
        prev.coinTossResult.receivingTeamId === prev.homeTeam.id ? prev.homeTeam : prev.awayTeam;

      const kickoffEvent: SimulationEvent = {
        timestamp: Date.now(),
        gameId: prev.gameState.gameId,
        quarter: 1,
        time: '15:00',
        eventType: 'play',
        description: isTouchback
          ? `${kickingTeam.abbreviation} kicks off ${kickDistance} yards into the end zone. Touchback. ${receivingTeam.abbreviation} will start at the 25 yard line.`
          : `${kickingTeam.abbreviation} kicks off ${kickDistance} yards. ${receivingTeam.abbreviation} returns for ${returnYards} yards to the ${startingYardLine} yard line.`,
        details: {
          playType: 'kickoff',
          result: isTouchback ? 'touchback' : 'return',
          yardsGained: kickDistance,
          kickDistance,
          returnYards,
          startingYardLine,
          isTouchback,
          yardLine: 35,
        },
      };

      // Update game state with kickoff result
      const isReceivingHome = prev.coinTossResult.receivingTeamId === prev.homeTeam.id;

      // Initialize possessions for receiving team (first possession of the game)
      const updatedHomeStats = isReceivingHome
        ? { ...prev.homeTeamStats!, possessions: prev.homeTeamStats!.possessions + 1 }
        : prev.homeTeamStats;
      const updatedAwayStats = !isReceivingHome
        ? { ...prev.awayTeamStats!, possessions: prev.awayTeamStats!.possessions + 1 }
        : prev.awayTeamStats;

      const updatedGameState: SimulationGameState = {
        ...prev.gameState,
        isKickoff: false,
        possession: {
          teamId: prev.coinTossResult.receivingTeamId,
          isHome: isReceivingHome,
          driveNumber: 1,
          drivePlays: 0,
          driveYards: 0,
          driveStartTime: 900,
          driveStartYardLine: startingYardLine,
        },
        downAndDistance: {
          down: 1,
          distance: 10,
          lineOfScrimmage: startingYardLine,
          firstDownMarker: Math.min(100, startingYardLine + 10),
        },
        clock: {
          ...prev.gameState.clock,
          timeRemaining: 890, // 10 seconds elapsed for kickoff
        },
      };

      return {
        ...prev,
        ceremonyPhase: 'kickoff_result',
        kickoffResult,
        gameState: updatedGameState,
        plays: [kickoffEvent],
        homeTeamStats: updatedHomeStats,
        awayTeamStats: updatedAwayStats,
      };
    });
  };

  /**
   * Proceed from kickoff result to game play
   */
  const proceedToGamePlay = useCallback(
    (options?: GamePlayStart) => {
      console.log('[GamePlay] proceedToGamePlay called - starting actual game');
      const held = options?.held === true;
      // The first snap is scheduled below, before React renders the started game
      if (stateRef.current.gameState) {
        stateRef.current = {
          ...stateRef.current,
          ceremonyPhase: 'none',
          isPlaying: true,
          isPaused: held,
        };
      }
      setState((prev) => {
        if (!prev.gameState) {
          return prev;
        }

        // Note: Background simulation was already started in initializeGame
        // No need to start it again here - the first play resumes it after kickoff

        return {
          ...prev,
          ceremonyPhase: 'none',
          isPlaying: true,
          isPaused: held,
          gameState: {
            ...prev.gameState,
            phase: 'normal_play' as GamePhase,
            clock: {
              ...prev.gameState.clock,
              isRunning: true,
            },
          },
        };
      });

      // Start the async play execution loop
      if (!held) scheduleNextPlay();
    },
    [scheduleNextPlay]
  );

  /**
   * Pause the game
   */
  const pauseGame = useCallback(() => {
    trackEvent('live_paused');
    // Clear the timeout (not interval, since we use setTimeout now)
    if (playIntervalRef.current) {
      clearTimeout(playIntervalRef.current);
      playIntervalRef.current = null;
    }
    // The week's other games only move with the live game's plays, so they wait with it
    setState((prev) => ({ ...prev, isPaused: true }));
  }, []);

  /**
   * Resume the game
   */
  const resumeGame = useCallback(() => {
    // Only the decision itself resumes a 4th down: resuming would just meet it again and pause
    const { isAwaitingDecision, tacticalPrompt, playError } = stateRef.current;
    if (isAwaitingDecision && tacticalPrompt !== null && playError === null) return;
    setState((prev) => {
      const newState = {
        ...prev,
        isPaused: false,
        isAwaitingDecision: false,
        tacticalPrompt: null,
        playError: null,
      };

      // Update stateRef immediately so scheduleNextPlay can read the updated state
      stateRef.current = newState;

      return newState;
    });

    // Resume the async play execution loop
    // Use setTimeout to ensure stateRef has been updated
    setTimeout(() => scheduleNextPlay(), 0);
  }, [scheduleNextPlay]);

  /**
   * Play next play manually
   */
  const playNextPlay = useCallback(() => {
    snap()?.catch((err) => console.error('[GamePlay] playNextPlay:', err));
  }, [snap]);

  /**
   * Set simulation speed
   */
  const setSimulationSpeed = useCallback(
    (speed: SimulationSpeed) => {
      trackEvent('live_speed_changed', { speed });
      stateRef.current = { ...stateRef.current, speed };
      setState((prev) => {
        return { ...prev, speed };
      });

      // Restart the play loop with new speed (it will pick up the new speed from stateRef)
      if (playIntervalRef.current) {
        clearTimeout(playIntervalRef.current);
        playIntervalRef.current = null;
      }
      scheduleNextPlay(waitRef.current?.highlights, waitRef.current?.startedAt);
    },
    [scheduleNextPlay]
  );

  /**
   * Submit tactical decision
   */
  const submitDecision = useCallback(
    (optionId: string) => {
      console.log('[GamePlay] Decision submitted:', optionId);
      if (isFourthDownDecision(optionId)) {
        trackEvent('fourth_down_decision', { decision: optionId });
      }

      // 'auto' hands the 4th down to the server's play caller: the next play goes with no decision
      const finalOptionId = optionId;
      if (optionId === 'auto') {
        setState((prev) => {
          const newState = {
            ...prev,
            isAwaitingDecision: false,
            tacticalPrompt: null,
            isPaused: false,
          };
          stateRef.current = newState;
          setTimeout(() => scheduleNextPlay(), 0);
          return newState;
        });
        return;
      }

      // Store the decision and let executePlayAsync handle it via backend
      const tacticalDecision =
        finalOptionId === 'field_goal' || finalOptionId === 'punt' || finalOptionId === 'go_for_it'
          ? (finalOptionId as 'punt' | 'field_goal' | 'go_for_it')
          : undefined;

      if (tacticalDecision) {
        setState((prev) => {
          const newState = {
            ...prev,
            pendingTacticalDecision: tacticalDecision,
            isAwaitingDecision: false,
            tacticalPrompt: null,
            isPaused: false,
          };

          // Update stateRef immediately so scheduleNextPlay can read the updated state
          stateRef.current = newState;

          // Resume game execution - executePlayAsync will pick up the pending decision
          // Use setTimeout to ensure stateRef is updated before scheduling
          setTimeout(() => scheduleNextPlay(), 0);

          return newState;
        });
      } else {
        // Just resume without tactical decision
        setState((prev) => {
          const newState = {
            ...prev,
            isAwaitingDecision: false,
            tacticalPrompt: null,
            isPaused: false,
          };

          // Update stateRef immediately so scheduleNextPlay can read the updated state
          stateRef.current = newState;

          // Use setTimeout to ensure stateRef is updated before scheduling
          setTimeout(() => scheduleNextPlay(), 0);

          return newState;
        });
      }
    },
    [scheduleNextPlay]
  );

  /**
   * Reset game state
   */
  const resetGame = useCallback(() => {
    if (playIntervalRef.current) {
      clearTimeout(playIntervalRef.current);
      playIntervalRef.current = null;
    }
    playCountRef.current = 0;
    snapRef.current = null;
    setState(initialState);
  }, []);

  /**
   * Simulate entire game instantly
   */
  const simulateInstantly = useCallback(async () => {
    const current = stateRef.current;
    if (
      current.ceremonyPhase !== 'none' ||
      current.gameState?.phase === 'game_over' ||
      current.gameId === null
    ) {
      return;
    }

    // Stop the play loop and let a play already on its way land before the server takes over
    if (playIntervalRef.current) {
      clearTimeout(playIntervalRef.current);
      playIntervalRef.current = null;
    }
    const paused = { ...current, isPaused: true, isLoading: true, isSimulatingInstantly: true };
    stateRef.current = paused;
    setState(paused);
    await playInFlightRef.current;
    await resyncReadRef.current;
    // A snap asked for ahead is played on the server already; Sim to End goes on after it.
    const ahead = prefetchRef.current;
    prefetchRef.current = null;
    if (ahead !== null) await ahead.result;

    const finished = await finishLiveGame(current.gameId);
    if (finished.kind === 'finished') snapRef.current = finished.nextSnap;
    // The browser only counted the plays it ran: the summary takes the whole game's box score
    const boxScore = finished.kind === 'finished' ? finished.boxScore : null;
    const { gameId, homeTeam, awayTeam } = current;
    const wholeGameStats =
      boxScore && homeTeam && awayTeam
        ? {
            homeTeamStats: teamStatsFromBoxScore(homeTeam.id, gameId, boxScore.home),
            awayTeamStats: teamStatsFromBoxScore(awayTeam.id, gameId, boxScore.away),
          }
        : {};
    setState((prev) => {
      if (finished.kind === 'failed') {
        return {
          ...prev,
          isLoading: false,
          isSimulatingInstantly: false,
          playError: finished.message,
        };
      }
      const { game } = finished;
      return {
        ...prev,
        isLoading: false,
        isSimulatingInstantly: false,
        isPlaying: false,
        isPaused: false,
        playError: null,
        ...wholeGameStats,
        gameState: prev.gameState
          ? {
              ...prev.gameState,
              phase: 'game_over' as GamePhase,
              score: scoreFromServer(game),
              clock: {
                ...prev.gameState.clock,
                quarter: Math.min(game.quarter, 5) as SimulationGameState['clock']['quarter'],
                timeRemaining: 0,
              },
            }
          : null,
      };
    });
  }, []);

  /**
   * Toggle AI decision maker on/off
   */
  const toggleAiDecisionMaker = useCallback(() => {
    trackEvent('live_coach_decides_toggled', { enabled: !stateRef.current.aiDecisionMaker });
    setState((prev) => {
      const newValue = !prev.aiDecisionMaker;
      console.log('[GamePlay] Toggling AI decision maker:', newValue);

      // Turned on while the game waits (a 4th-down prompt, or a pause), it resumes; the server's
      // play caller then calls the user's 4th downs as it calls the opponent's.
      if (newValue && prev.isPaused && prev.isPlaying) {
        const newState = {
          ...prev,
          aiDecisionMaker: newValue,
          isPaused: false,
          isAwaitingDecision: false,
          tacticalPrompt: null,
        };
        stateRef.current = newState;
        setTimeout(() => scheduleNextPlay(), 0);
        return newState;
      }

      return {
        ...prev,
        aiDecisionMaker: newValue,
      };
    });
  }, [scheduleNextPlay]);

  // Cleanup: Clear intervals when component unmounts (user navigates away)
  useEffect(() => {
    return () => {
      console.log('[GamePlay] Cleaning up intervals on unmount');
      if (playIntervalRef.current) {
        clearTimeout(playIntervalRef.current);
        playIntervalRef.current = null;
      }
    };
  }, []);

  // CRITICAL: Cleanup polling when the engine unmounts
  useEffect(() => {
    return () => {
      console.log('[GamePlayProvider] Component unmounting - cleaning up ALL intervals');
      if (playIntervalRef.current) {
        clearTimeout(playIntervalRef.current);
        playIntervalRef.current = null;
      }
    };
  }, []);

  // DIVERGENCE from the auth.tsx / franchise.tsx inline-spread convention:
  // the actions object is memoized on the 13 callbacks rather than rebuilt on
  // every render. This is required by the split-context design — the actions
  // context value must keep a stable identity so action-only consumers (e.g.
  // control bars, keyboard shortcuts) never re-render when live game state
  // changes. Rebuilding it inline would defeat the entire point of the split.
  const holdForReplay = useCallback((ms: number) => {
    replayHoldRef.current = Math.max(replayHoldRef.current, Date.now() + ms);
  }, []);

  const applyAggressiveness = useCallback((aggressiveness: GameLevelsView) => {
    setState((prev) => ({ ...prev, aggressiveness }));
  }, []);

  const heldSnap = useCallback(() => snapRef.current, []);

  const actions = useMemo<GameActionsValue>(
    () => ({
      initializeGame,
      handleCoinTossChoices,
      startGame,
      proceedToKickoff,
      proceedToGamePlay,
      pauseGame,
      resumeGame,
      playNextPlay,
      setSimulationSpeed,
      submitDecision,
      resetGame,
      simulateInstantly,
      toggleAiDecisionMaker,
      holdForReplay,
      applyAggressiveness,
      heldSnap,
    }),
    [
      initializeGame,
      handleCoinTossChoices,
      startGame,
      proceedToKickoff,
      proceedToGamePlay,
      pauseGame,
      resumeGame,
      playNextPlay,
      setSimulationSpeed,
      submitDecision,
      resetGame,
      simulateInstantly,
      toggleAiDecisionMaker,
      holdForReplay,
      applyAggressiveness,
      heldSnap,
    ]
  );

  return { state, actions };
}
