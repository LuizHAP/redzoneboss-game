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

import type { CoinTossResult, KickoffResult } from '@endzone/shared/types/ceremony';
import type {
  SimulationGameState,
  SimulationEvent,
  PlayOutcome,
  GamePhase,
} from '@endzone/shared/types/simulation';
import { useState, useCallback, useRef, useEffect, useMemo } from 'react';

import { yardsToEndzone } from '../yardsToEndzone';
import { autoDecideTacticalPrompt, resolveAiDecisionOnToggle } from './aiDecisionMaker';
import { loadGameInitialization, buildInitialTeamStats } from './engineActions';
import { initialState, type GameEngineState } from './engineState';
import { executePlayAsync as runPlayAsync } from './executePlayAsync';
import { replayPause } from './fieldHighlights';
import { formatTime } from './formatTime';
import { generateMockPlay } from './generateMockPlay';
import { applyServedKickoff, executeBackendKickoff } from './openingKickoff';
import type {
  GameActionsValue,
  SimulationSpeed,
  TeamInfo,
  TacticalPrompt,
  BackgroundGame,
} from './types';

export interface GameEngine {
  state: GameEngineState;
  actions: GameActionsValue;
}

export function useGameEngine(): GameEngine {
  const [state, setState] = useState<GameEngineState>(initialState);
  const playIntervalRef = useRef<NodeJS.Timeout | null>(null);
  const playCountRef = useRef(0);
  const liveStatusIntervalRef = useRef<NodeJS.Timeout | null>(null);
  // Track current state for async access in executePlayAsync
  const stateRef = useRef(state);
  stateRef.current = state;
  // Track if background games have been resumed after kickoff
  const backgroundGamesResumedRef = useRef(false);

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
    if (!state.gameState || state.plays.length > 0) return;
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
  }, [state.gameState, state.plays.length]);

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
   * The network/load flow lives in `engineActions.loadGameInitialization`; the
   * `setState` sequencing stays here because its ordering relative to the ref
   * resets below is load-bearing.
   */
  const initializeGame = useCallback(
    async (
      gameId: string,
      homeTeam: TeamInfo,
      awayTeam: TeamInfo,
      userTeamId: string | null
    ): Promise<void> => {
      console.log('[GamePlay] Initializing game:', {
        gameId,
        homeTeam: homeTeam.name,
        awayTeam: awayTeam.name,
        userTeamId,
      });
      setState((prev) => ({ ...prev, isLoading: true, error: null }));

      try {
        const { weekGames, currentWeek } = await loadGameInitialization(gameId);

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
        });

        playCountRef.current = 0;
        backgroundGamesResumedRef.current = false;
        console.log('[GamePlay] Game initialized, waiting for coin toss', {
          gameId,
          ceremonyPhase: 'coin_toss',
          backgroundGames: weekGames.length,
          currentWeek,
          isLoading: false,
        });

        // Start background game simulation when entering Live game
        // This will start the other games in the week automatically
        if (currentWeek > 0 && gameId) {
          const apiUrl = import.meta.env.VITE_API_URL || 'http://localhost:3001/api';
          fetch(`${apiUrl}/schedule/week/${currentWeek}/start-background-simulation`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              excludeGameId: gameId,
              simulationSpeed: 'fast',
            }),
          })
            .then((res) => res.json())
            .then((data) => {
              console.log('[GamePlay] Background simulation started on initialize:', data);
              // Immediately pause background games until user's kickoff completes
              return fetch(`${apiUrl}/schedule/week/${currentWeek}/pause-background-simulation`, {
                method: 'POST',
              });
            })
            .then(() => {
              console.log('[GamePlay] Background simulation paused until kickoff');
            })
            .catch((err) => {
              console.error(
                '[GamePlay] Failed to start/pause background simulation on initialize:',
                err
              );
            });
        }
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
        if (!prev.gameId || !prev.homeTeam || !prev.awayTeam) {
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
   * Execute a single play (synchronous mock generation).
   *
   * NOT extracted: the whole body is one `setState` updater whose branches
   * return different next-states and mutate `playIntervalRef`/`playCountRef`
   * mid-closure. Moving it behind a function boundary would change when those
   * refs are touched relative to React's state commit.
   */
  const executePlay = useCallback(() => {
    setState((prev) => {
      if (!prev.gameState || !prev.homeTeam || !prev.awayTeam) return prev;

      // Don't execute plays if game is paused (waiting for decision)
      if (prev.isPaused || prev.isAwaitingDecision) {
        return prev;
      }

      if (prev.gameState.phase === 'game_over') {
        // Stop the interval when game is over
        if (playIntervalRef.current) {
          clearInterval(playIntervalRef.current);
          playIntervalRef.current = null;
        }

        // Stop the live status polling when game is over
        if (liveStatusIntervalRef.current) {
          clearInterval(liveStatusIntervalRef.current);
          liveStatusIntervalRef.current = null;
        }

        // Log current state of all background games
        console.log('=== GAME OVER - BACKGROUND GAMES STATUS ===');
        console.log(`User's game finished. Week ${prev.currentWeek}`);
        console.log(`Background games status (${prev.backgroundGames.length} games):`);
        prev.backgroundGames.forEach((game, index) => {
          console.log(
            `  [${index + 1}] ${game.awayTeamAbbr} @ ${game.homeTeamAbbr}: ${game.awayScore}-${game.homeScore} | Status: ${game.status} | Q${game.quarter || '?'} ${game.timeRemaining ? `${Math.floor(game.timeRemaining / 60)}:${(game.timeRemaining % 60).toString().padStart(2, '0')}` : 'N/A'}`
          );
        });
        console.log('==========================================');

        // Accelerate background simulation to finish quickly
        const apiUrl = import.meta.env.VITE_API_URL || 'http://localhost:3001/api';
        if (prev.currentWeek > 0) {
          fetch(`${apiUrl}/schedule/week/${prev.currentWeek}/accelerate-background-simulation`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ simulationSpeed: 'very_fast' }),
          })
            .then((res) => res.json())
            .then((data) => {
              console.log('[GamePlay] Background simulation accelerated to fast speed:', data);
            })
            .catch((err) => {
              console.error('[GamePlay] Failed to accelerate background simulation:', err);
            });
        }

        return { ...prev, isPlaying: false };
      }

      // Check for auto-punt situation BEFORE generating play
      const isPossessionHome = prev.gameState.possession?.isHome ?? true;
      const currentDown = prev.gameState.downAndDistance?.down ?? 1;
      const isFourthDown = currentDown === 4;

      if (isFourthDown) {
        const yardLine = prev.gameState.downAndDistance?.lineOfScrimmage ?? 25;
        const distance = prev.gameState.downAndDistance?.distance ?? 10;
        const possessionTeamId = isPossessionHome ? prev.homeTeam?.id : prev.awayTeam?.id;
        const isUserTeamPossession = possessionTeamId === prev.userTeamId;
        const yardsToGo = yardsToEndzone(yardLine);

        // Check if in field goal range (within 55 yards of opponent's endzone)
        const isInFieldGoalRange = yardsToGo <= 38; // 55 yard kick = 38 yards from endzone + 17 for holder

        // Realistic 4th down decision logic:
        // Auto decision for opponent teams:
        // - Try field goal if in range (≤ 38 yards from endzone)
        // - Otherwise punt
        //
        // For user team, show modal only in "go for it" situations:
        // - In field goal range OR
        // - Very short yardage (≤ 2 yards) OR
        // - In opponent territory AND short yardage (< 50 yards to go AND ≤ 4 yards needed)
        //
        // Auto-punt in all other cases (own territory with > 2 yards to go)
        const shouldAutoPunt = !isUserTeamPossession
          ? !isInFieldGoalRange // Opponent: punt if NOT in FG range
          : yardsToGo > 50 && distance > 2; // User: auto-punt in own territory unless very short

        const shouldAutoFieldGoal = !isUserTeamPossession && isInFieldGoalRange;

        if (shouldAutoFieldGoal) {
          // Execute auto-field goal for opponent team
          const offenseTeamId = isPossessionHome ? prev.homeTeam.id : prev.awayTeam.id;
          const offenseTeamAbbr = isPossessionHome
            ? prev.homeTeam.abbreviation
            : prev.awayTeam.abbreviation;
          const fgDistance = yardsToGo + 17; // Distance to endzone plus holder
          const isGood = Math.random() < Math.max(0.3, 0.95 - (fgDistance - 20) * 0.015); // Better % for shorter kicks

          const newScore = { ...prev.gameState.score };
          const currentQuarterIndex = Math.min(prev.gameState.clock.quarter - 1, 4);

          const newHomeByQuarter = [...prev.gameState.score.homeByQuarter] as [
            number,
            number,
            number,
            number,
            number,
          ];
          const newAwayByQuarter = [...prev.gameState.score.awayByQuarter] as [
            number,
            number,
            number,
            number,
            number,
          ];

          const qIdx = currentQuarterIndex;
          if (isGood) {
            if (isPossessionHome) {
              newScore.home += 3;
              const prevQ = newHomeByQuarter[qIdx];
              if (prevQ !== undefined) newHomeByQuarter[qIdx] = prevQ + 3;
            } else {
              newScore.away += 3;
              const prevQ = newAwayByQuarter[qIdx];
              if (prevQ !== undefined) newAwayByQuarter[qIdx] = prevQ + 3;
            }
          }

          newScore.homeByQuarter = newHomeByQuarter;
          newScore.awayByQuarter = newAwayByQuarter;

          const fgEvent: SimulationEvent = {
            timestamp: Date.now(),
            gameId: prev.gameState.gameId,
            quarter: prev.gameState.clock.quarter,
            time: formatTime(prev.gameState.clock.timeRemaining),
            eventType: isGood ? 'scoring' : 'play',
            description: `${offenseTeamAbbr} ${fgDistance}-yard field goal ${isGood ? 'is GOOD' : 'is NO GOOD'}`,
            details: {
              playType: 'field_goal',
              result: isGood ? 'field_goal_good' : 'field_goal_miss',
              yardsGained: fgDistance,
              distance: fgDistance,
              points: isGood ? 3 : 0,
              isScoring: isGood,
              scoringTeamId: isGood ? offenseTeamId : undefined,
              down: prev.gameState.downAndDistance?.down ?? 4,
              yardLine: prev.gameState.downAndDistance?.lineOfScrimmage ?? 80,
            },
          };

          const fgOutcome: PlayOutcome = {
            playType: 'field_goal',
            result: isGood ? 'field_goal_good' : 'field_goal_miss',
            yardsGained: fgDistance,
            isFirstDown: false,
            isTurnover: false,
            isScoring: isGood,
            ...(isGood ? { scoringType: 'field_goal' as const, pointsScored: 3 } : {}),
            ...(isGood ? { scoringTeamId: offenseTeamId } : {}),
            description: `Field goal ${isGood ? 'good' : 'missed'}: ${fgDistance} yards`,
            timeElapsed: 15,
          };

          // Change possession and reset down/distance
          const newPossession = prev.gameState.possession
            ? {
                ...prev.gameState.possession,
                teamId: isPossessionHome ? (prev.awayTeam?.id ?? '') : (prev.homeTeam?.id ?? ''),
                isHome: !isPossessionHome,
                driveNumber: prev.gameState.possession.driveNumber + 1,
                drivePlays: 0,
                driveYards: 0,
                driveStartYardLine: 25,
              }
            : null;

          const autoFGState: SimulationGameState = {
            ...prev.gameState,
            score: newScore,
            possession: newPossession,
            downAndDistance: {
              down: 1,
              distance: 10,
              lineOfScrimmage: 25,
              firstDownMarker: 35,
            },
            clock: {
              ...prev.gameState.clock,
              timeRemaining: Math.max(0, prev.gameState.clock.timeRemaining - 15),
            },
          };

          playCountRef.current += 1;

          // Update stats for field goal
          let updatedHomeStats = isPossessionHome
            ? {
                ...prev.homeTeamStats!,
                fieldGoalAttempts: prev.homeTeamStats!.fieldGoalAttempts + 1,
                fieldGoalsMade: prev.homeTeamStats!.fieldGoalsMade + (isGood ? 1 : 0),
              }
            : prev.homeTeamStats;
          let updatedAwayStats = !isPossessionHome
            ? {
                ...prev.awayTeamStats!,
                fieldGoalAttempts: prev.awayTeamStats!.fieldGoalAttempts + 1,
                fieldGoalsMade: prev.awayTeamStats!.fieldGoalsMade + (isGood ? 1 : 0),
              }
            : prev.awayTeamStats;

          // Track possessions - receiving team gains possession after field goal
          const _receivingTeamId = isPossessionHome ? prev.awayTeam?.id : prev.homeTeam?.id;
          if (_receivingTeamId === prev.homeTeam?.id && updatedHomeStats) {
            updatedHomeStats = {
              ...updatedHomeStats,
              possessions: updatedHomeStats.possessions + 1,
            };
          } else if (updatedAwayStats) {
            updatedAwayStats = {
              ...updatedAwayStats,
              possessions: updatedAwayStats.possessions + 1,
            };
          }

          return {
            ...prev,
            gameState: autoFGState,
            plays: [...prev.plays, fgEvent],
            lastPlayOutcome: fgOutcome,
            homeTeamStats: updatedHomeStats,
            awayTeamStats: updatedAwayStats,
          };
        }

        if (shouldAutoPunt) {
          // Execute auto-punt
          const offenseTeamId = isPossessionHome ? prev.homeTeam.id : prev.awayTeam.id;
          const offenseTeamAbbr = isPossessionHome
            ? prev.homeTeam.abbreviation
            : prev.awayTeam.abbreviation;
          const defenseTeamAbbr = isPossessionHome
            ? prev.awayTeam.abbreviation
            : prev.homeTeam.abbreviation;
          const puntDistance = 40 + Math.floor(Math.random() * 15);

          // Calculate where ball lands:
          // - Punt goes backwards from attack direction
          // - Ball lands at: yardLine - puntDistance
          // - If in endzone (< 0), it's a touchback (receiving team starts at 25)
          // - Otherwise, receiving team gets ball at: 100 - ballLandsAt (opposite field position)
          const ballLandsAt = yardLine - puntDistance;
          const isTouchback = ballLandsAt <= 0;
          const returnYards = isTouchback ? 0 : Math.floor(Math.random() * 10);
          const startingYardLine = isTouchback ? 25 : Math.min(35, 100 - ballLandsAt + returnYards);

          const puntEvent: SimulationEvent = {
            timestamp: Date.now(),
            gameId: prev.gameState.gameId,
            quarter: prev.gameState.clock.quarter,
            time: formatTime(prev.gameState.clock.timeRemaining),
            eventType: 'play',
            description: isTouchback
              ? `${offenseTeamAbbr} punts ${puntDistance} yards. Touchback. ${defenseTeamAbbr} starts at the 25-yard line.`
              : `${offenseTeamAbbr} punts ${puntDistance} yards. ${defenseTeamAbbr} returns for ${returnYards} yards to the ${startingYardLine}-yard line.`,
            details: {
              playType: 'punt',
              result: 'punt',
              yardsGained: puntDistance,
              puntDistance,
              returnYards,
              startingYardLine,
              down: prev.gameState.downAndDistance?.down ?? 4,
              yardLine: yardLine,
              offenseTeamId,
            },
          };

          const puntOutcome: PlayOutcome = {
            playType: 'punt',
            result: 'return',
            yardsGained: puntDistance,
            isFirstDown: false,
            isTurnover: false,
            isScoring: false,
            description: `Punt: ${puntDistance} yards`,
            timeElapsed: 12,
          };

          // Change possession and reset down/distance
          const newPossession = prev.gameState.possession
            ? {
                ...prev.gameState.possession,
                teamId: isPossessionHome ? (prev.awayTeam?.id ?? '') : (prev.homeTeam?.id ?? ''),
                isHome: !isPossessionHome,
                driveNumber: prev.gameState.possession.driveNumber + 1,
                drivePlays: 0,
                driveYards: 0,
                driveStartYardLine: 25,
              }
            : null;

          const autoPuntState: SimulationGameState = {
            ...prev.gameState,
            possession: newPossession,
            downAndDistance: {
              down: 1,
              distance: 10,
              lineOfScrimmage: 25,
              firstDownMarker: 35,
            },
            clock: {
              ...prev.gameState.clock,
              timeRemaining: Math.max(0, prev.gameState.clock.timeRemaining - 12),
            },
          };

          playCountRef.current += 1;

          // Update stats for punt
          let updatedHomeStats = isPossessionHome
            ? { ...prev.homeTeamStats!, punts: prev.homeTeamStats!.punts + 1 }
            : prev.homeTeamStats;
          let updatedAwayStats = !isPossessionHome
            ? { ...prev.awayTeamStats!, punts: prev.awayTeamStats!.punts + 1 }
            : prev.awayTeamStats;

          // Track possessions - receiving team gains possession after punt
          const _receivingTeamId2 = isPossessionHome ? prev.awayTeam?.id : prev.homeTeam?.id;
          if (_receivingTeamId2 === prev.homeTeam?.id && updatedHomeStats) {
            updatedHomeStats = {
              ...updatedHomeStats,
              possessions: updatedHomeStats.possessions + 1,
            };
          } else if (updatedAwayStats) {
            updatedAwayStats = {
              ...updatedAwayStats,
              possessions: updatedAwayStats.possessions + 1,
            };
          }

          return {
            ...prev,
            gameState: autoPuntState,
            plays: [...prev.plays, puntEvent],
            lastPlayOutcome: puntOutcome,
            homeTeamStats: updatedHomeStats,
            awayTeamStats: updatedAwayStats,
          };
        }
      }

      const { event, outcome, newState } = generateMockPlay(
        prev.gameState,
        playCountRef.current,
        prev.homeTeam.id,
        prev.awayTeam.id,
        prev.homeTeam,
        prev.awayTeam
      );

      playCountRef.current += 1;

      // Update team stats
      let newHomeStats = prev.homeTeamStats;
      let newAwayStats = prev.awayTeamStats;

      if (newHomeStats && newAwayStats) {
        const offenseStats = isPossessionHome ? newHomeStats : newAwayStats;
        const isPass = outcome.playType === 'pass';
        const isRun = outcome.playType === 'run';
        const isTD = outcome.result === 'touchdown';

        const updatedOffenseStats = {
          ...offenseStats,
          totalPlays: offenseStats.totalPlays + 1,
          totalYards: offenseStats.totalYards + outcome.yardsGained,
          passingYards: isPass
            ? offenseStats.passingYards + outcome.yardsGained
            : offenseStats.passingYards,
          rushingYards: !isPass
            ? offenseStats.rushingYards + outcome.yardsGained
            : offenseStats.rushingYards,
          passingAttempts: isPass ? offenseStats.passingAttempts + 1 : offenseStats.passingAttempts,
          passingCompletions:
            isPass && outcome.result === 'complete'
              ? offenseStats.passingCompletions + 1
              : offenseStats.passingCompletions,
          passingTouchdowns:
            isPass && isTD ? offenseStats.passingTouchdowns + 1 : offenseStats.passingTouchdowns,
          rushingAttempts: !isPass
            ? offenseStats.rushingAttempts + 1
            : offenseStats.rushingAttempts,
          rushingTouchdowns:
            isRun && isTD ? offenseStats.rushingTouchdowns + 1 : offenseStats.rushingTouchdowns,
          receivingTouchdowns:
            isPass && isTD
              ? offenseStats.receivingTouchdowns + 1
              : offenseStats.receivingTouchdowns,
          firstDowns: outcome.isFirstDown ? offenseStats.firstDowns + 1 : offenseStats.firstDowns,
        };

        if (isPossessionHome) {
          newHomeStats = updatedOffenseStats;
        } else {
          newAwayStats = updatedOffenseStats;
        }
      }

      // Track possessions - increment when possession changes
      const previousPossessionTeamId = prev.gameState.possession?.teamId;
      const newPossessionTeamId = newState.possession?.teamId;

      if (newPossessionTeamId && previousPossessionTeamId !== newPossessionTeamId) {
        // Possession changed - increment for the team gaining possession
        if (newPossessionTeamId === prev.homeTeam?.id && newHomeStats) {
          newHomeStats = { ...newHomeStats, possessions: newHomeStats.possessions + 1 };
        } else if (newAwayStats) {
          newAwayStats = { ...newAwayStats, possessions: newAwayStats.possessions + 1 };
        }
      }

      // Check for quarter change
      if (newState.clock.timeRemaining <= 0 && newState.clock.quarter < 4) {
        newState.clock.quarter = (newState.clock.quarter + 1) as 1 | 2 | 3 | 4;
        newState.clock.timeRemaining = 900;
      }

      // 4th down decision logic for user's team (only show prompt for non-auto-punt situations)
      // Auto-punt was already handled above, so this only checks if we need to show the prompt
      const nextDown = newState.downAndDistance?.down ?? 1;
      const isNextFourthDown = nextDown === 4;
      const nextYardLine = newState.downAndDistance?.lineOfScrimmage ?? 25;
      const nextDistance = newState.downAndDistance?.distance ?? 10;

      // Determine which team has possession in the NEW state
      const nextIsPossessionHome = newState.possession?.isHome ?? true;
      const nextPossessionTeamId = nextIsPossessionHome ? prev.homeTeam?.id : prev.awayTeam?.id;
      const isNextUserTeamPossession = nextPossessionTeamId === prev.userTeamId;

      // Check if next play will need a decision
      const nextYardsToEndzone = yardsToEndzone(nextYardLine);

      // Field goal is possible when team is within ~55 yards of opponent's endzone (38 yards + 17 for holder)
      const isInFieldGoalRange = nextYardsToEndzone <= 38;

      // Auto-punt logic matching the executePlay logic
      // Auto-punt in own territory (>50 yards) unless very short yardage (≤2 yards)
      const willAutoPunt =
        !isNextUserTeamPossession || (nextYardsToEndzone > 50 && nextDistance > 2);

      let shouldShowPrompt = false;
      let tacticalPrompt: TacticalPrompt | null = null;

      // Only show prompt if:
      // 1. Next down is 4th down
      // 2. It's the user's team
      // 3. Not in an obvious punt situation (in FG range, short yardage, or opponent territory)
      // 4. NOT simulating instantly (auto-decide during instant simulation)
      if (
        isNextFourthDown &&
        isNextUserTeamPossession &&
        !willAutoPunt &&
        !prev.isSimulatingInstantly
      ) {
        shouldShowPrompt = true;

        // Calculate field goal distance (yards to endzone + 17 for snap/holder)
        const fieldGoalDistance = nextYardsToEndzone + 17;

        tacticalPrompt = {
          type: 'fourth_down',
          message: `4th Down Decision${isInFieldGoalRange ? ' (Field Goal Range)' : ''}`,
          options: [
            { id: 'go_for_it', label: 'Go for it', description: 'Try to convert the 4th down' },
            { id: 'punt', label: 'Punt', description: 'Punt the ball to the other team' },
            ...(isInFieldGoalRange
              ? [
                  {
                    id: 'field_goal',
                    label: 'Field Goal',
                    description: `Attempt a ${fieldGoalDistance}-yard field goal`,
                  },
                ]
              : []),
          ],
        };
      }

      return {
        ...prev,
        gameState: newState,
        plays: [...prev.plays, event],
        lastPlayOutcome: outcome,
        homeTeamStats: newHomeStats,
        awayTeamStats: newAwayStats,
        isAwaitingDecision: shouldShowPrompt,
        tacticalPrompt,
        isPaused: shouldShowPrompt ? true : prev.isPaused,
      };
    });
  }, []);

  /**
   * Execute a single play via backend API (async version).
   *
   * The resolution loop itself lives in `executePlayAsync.ts`; this wrapper
   * only supplies the engine context (setState + refs) so the extraction is a
   * pure move behind the same call site.
   */
  const executePlayAsync = useCallback(async () => {
    await runPlayAsync({
      setState,
      stateRef,
      playIntervalRef,
      playCountRef,
      liveStatusIntervalRef,
      backgroundGamesResumedRef,
    });
  }, []);

  /**
   * Schedule next play (recursive scheduling for async execution)
   */
  const scheduleNextPlay = useCallback(() => {
    const currentState = stateRef.current;

    // Don't schedule if game is paused, awaiting decision, or over
    if (
      currentState.isPaused ||
      currentState.isAwaitingDecision ||
      currentState.gameState?.phase === 'game_over'
    ) {
      return;
    }

    const delay =
      getPlayDelay(currentState.speed) +
      replayPause(currentState.speed, currentState.fieldHighlights);

    if (delay > 0) {
      playIntervalRef.current = setTimeout(() => {
        executePlayAsync()
          .then(() => scheduleNextPlay())
          .catch((err) => console.error('[GamePlay] executePlayAsync:', err));
      }, delay) as unknown as NodeJS.Timeout;
    } else {
      // Instant mode - execute plays as fast as possible
      executePlayAsync()
        .then(() => scheduleNextPlay())
        .catch((err) => console.error('[GamePlay] executePlayAsync:', err));
    }
  }, [executePlayAsync, getPlayDelay]);

  /**
   * Start the game simulation (shows coin toss modal first)
   */
  const startGame = useCallback(() => {
    console.log('[GamePlay] startGame called - showing coin toss');
    setState((prev) => {
      // Allow starting game even if gameState is null (initial state before coin toss)
      // gameState will be created after coin toss is complete
      if (!prev.gameId || !prev.homeTeam || !prev.awayTeam) {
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
    void (gameId ? executeBackendKickoff(gameId, receivingTeam) : Promise.resolve(null)).then(
      (served) => {
        if (served) {
          setState((prev) => applyServedKickoff(prev, served));
          return;
        }
        drawLocalKickoff();
      }
    );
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
  const proceedToGamePlay = useCallback(() => {
    console.log('[GamePlay] proceedToGamePlay called - starting actual game');
    setState((prev) => {
      if (!prev.gameState) {
        return prev;
      }

      // Note: Background simulation was already started in initializeGame
      // No need to start it again here - polling will resume it after kickoff

      // Start polling for live status updates with enhanced data
      const apiUrl = import.meta.env.VITE_API_URL || 'http://localhost:3001/api';
      liveStatusIntervalRef.current = setInterval(() => {
        // Stop polling if game is no longer active
        const current = stateRef.current;

        // Multiple checks to ensure polling stops
        if (
          !current.isPlaying ||
          current.gameState?.phase === 'game_over' ||
          !current.gameState ||
          current.ceremonyPhase !== 'none'
        ) {
          if (liveStatusIntervalRef.current) {
            console.log('[GamePlay] Polling check: stopping polling', {
              isPlaying: current.isPlaying,
              phase: current.gameState?.phase,
              hasGameState: !!current.gameState,
              ceremonyPhase: current.ceremonyPhase,
            });
            clearInterval(liveStatusIntervalRef.current);
            liveStatusIntervalRef.current = null;
          }
          return;
        }

        if (prev.currentWeek > 0) {
          fetch(`${apiUrl}/schedule/week/${prev.currentWeek}/live-status-enhanced`)
            .then((res) => res.json())
            .then((data) => {
              if (data.success && data.data) {
                setState((current) => ({
                  ...current,
                  backgroundGames: current.backgroundGames.map((game) => {
                    const updated = data.data.find((g: { id: string }) => g.id === game.id);
                    if (updated) {
                      const newHomeScore = updated.homeScore || 0;
                      const newAwayScore = updated.awayScore || 0;

                      // Detect who scored (if score changed)
                      let lastScoringTeam: 'home' | 'away' | undefined;
                      if (newHomeScore > game.homeScore) {
                        lastScoringTeam = 'home';
                      } else if (newAwayScore > game.awayScore) {
                        lastScoringTeam = 'away';
                      }

                      // Use lastScoringTeam from enhanced data if available
                      const scoringTeam = updated.lastScoringTeam || lastScoringTeam;

                      const timeRemainingSec = updated.timeRemaining
                        ? parseInt(updated.timeRemaining.split(':')[0], 10) * 60 +
                          parseInt(updated.timeRemaining.split(':')[1] ?? '0', 10)
                        : 0;
                      return {
                        ...game,
                        homeScore: newHomeScore,
                        awayScore: newAwayScore,
                        status: updated.status,
                        quarter: updated.quarter,
                        timeRemaining: timeRemainingSec,
                        ...(updated.status === 'in_progress' && scoringTeam !== undefined
                          ? { lastScoringTeam: scoringTeam }
                          : {}),
                      } as BackgroundGame;
                    }
                    return game;
                  }),
                }));
              }
            })
            .catch((err) => {
              console.error('[GamePlay] Failed to fetch live status:', err);
            });
        }
      }, 5000); // Poll every 5 seconds for real-time updates

      return {
        ...prev,
        ceremonyPhase: 'none',
        isPlaying: true,
        isPaused: false,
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
    scheduleNextPlay();
  }, [scheduleNextPlay]);

  /**
   * Pause the game
   */
  const pauseGame = useCallback(() => {
    // Clear the timeout (not interval, since we use setTimeout now)
    if (playIntervalRef.current) {
      clearTimeout(playIntervalRef.current);
      playIntervalRef.current = null;
    }
    setState((prev) => {
      // Pause background simulations when user pauses their game
      if (prev.currentWeek) {
        const apiUrl = import.meta.env.VITE_API_URL || 'http://localhost:3001/api';
        fetch(`${apiUrl}/schedule/week/${prev.currentWeek}/pause-background-simulation`, {
          method: 'POST',
        }).catch((error) => {
          console.error('[GamePlay] Error pausing background simulations:', error);
        });
      }
      return { ...prev, isPaused: true };
    });
  }, []);

  /**
   * Resume the game
   */
  const resumeGame = useCallback(() => {
    setState((prev) => {
      // Resume background simulations when user resumes their game
      if (prev.currentWeek) {
        const apiUrl = import.meta.env.VITE_API_URL || 'http://localhost:3001/api';
        fetch(`${apiUrl}/schedule/week/${prev.currentWeek}/resume-background-simulation`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ simulationSpeed: 'normal' }),
        }).catch((error) => {
          console.error('[GamePlay] Error resuming background simulations:', error);
        });
      }

      const newState = {
        ...prev,
        isPaused: false,
        isAwaitingDecision: false,
        tacticalPrompt: null,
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
    executePlayAsync().catch((err) => console.error('[GamePlay] playNextPlay:', err));
  }, [executePlayAsync]);

  /**
   * Set simulation speed
   */
  const setSimulationSpeed = useCallback(
    (speed: SimulationSpeed) => {
      setState((prev) => {
        return { ...prev, speed };
      });

      // Restart the play loop with new speed (it will pick up the new speed from stateRef)
      if (playIntervalRef.current) {
        clearTimeout(playIntervalRef.current);
        playIntervalRef.current = null;
      }
      scheduleNextPlay();
    },
    [scheduleNextPlay]
  );

  /**
   * Submit tactical decision
   */
  const submitDecision = useCallback(
    (optionId: string) => {
      console.log('[GamePlay] Decision submitted:', optionId);

      // Handle auto-decision: AI chooses the best option
      const finalOptionId = optionId;
      if (optionId === 'auto') {
        let computedOptionId: string | null = null;

        setState((prev) => {
          computedOptionId = resolveAiDecisionOnToggle(prev);
          return prev;
        });

        // Only re-call if there was actually a pending decision to resolve — otherwise
        // this would re-enter with optionId still 'auto' and loop forever.
        if (computedOptionId) {
          setTimeout(() => submitDecision(computedOptionId as string), 100);
        } else {
          console.warn('[GamePlay] submitDecision("auto") called with no pending decision');
        }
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
    if (liveStatusIntervalRef.current) {
      clearInterval(liveStatusIntervalRef.current);
      liveStatusIntervalRef.current = null;
    }
    playCountRef.current = 0;
    backgroundGamesResumedRef.current = false;
    setState(initialState);
  }, []);

  /**
   * Simulate entire game instantly
   */
  const simulateInstantly = useCallback(async () => {
    setState((prev) => {
      // Don't simulate if game hasn't started yet (still in ceremony)
      if (prev.ceremonyPhase !== 'none') {
        console.log(
          '[GamePlay] Cannot simulate instantly - still in ceremony phase:',
          prev.ceremonyPhase
        );
        return prev;
      }

      // Don't simulate if game is already over
      if (prev.gameState?.phase === 'game_over') {
        console.log('[GamePlay] Cannot simulate instantly - game is already over');
        return prev;
      }

      return { ...prev, isLoading: true, isSimulatingInstantly: true };
    });

    // Small delay to allow UI to update
    await new Promise((resolve) => setTimeout(resolve, 100));

    // Simulate all plays at once
    for (let i = 0; i < 120; i++) {
      executePlay();

      // Check if game is over
      setState((prev) => {
        if (prev.gameState?.phase === 'game_over') {
          return prev;
        }
        return prev;
      });
    }

    setState((prev) => ({
      ...prev,
      isLoading: false,
      isSimulatingInstantly: false,
      isPlaying: false,
      gameState: prev.gameState
        ? {
            ...prev.gameState,
            phase: 'game_over' as GamePhase,
          }
        : null,
    }));
  }, [executePlay]);

  /**
   * Toggle AI decision maker on/off
   */
  const toggleAiDecisionMaker = useCallback(() => {
    setState((prev) => {
      const newValue = !prev.aiDecisionMaker;
      console.log('[GamePlay] Toggling AI decision maker:', newValue);

      // If turning on AI and there's a pending decision, auto-decide it using smart logic
      if (newValue && prev.isAwaitingDecision && prev.tacticalPrompt && prev.gameState) {
        console.log('[GamePlay] AI Decision Maker: Auto-deciding pending prompt');

        const chosenOption = resolveAiDecisionOnToggle(prev);

        // Small delay to make it feel natural
        setTimeout(() => {
          if (chosenOption) submitDecision(chosenOption);
        }, 500);

        return { ...prev, aiDecisionMaker: newValue };
      }

      // If turning on AI while the game is paused for any other reason (manual pause,
      // pause modal dismissed, etc.), resume the play loop so AI mode actually starts
      // advancing the game instead of sitting idle behind a stale "Resume" button.
      if (newValue && prev.isPaused && prev.isPlaying) {
        console.log('[GamePlay] AI Decision Maker: Resuming paused game loop');

        if (prev.currentWeek) {
          const apiUrl = import.meta.env.VITE_API_URL || 'http://localhost:3001/api';
          fetch(`${apiUrl}/schedule/week/${prev.currentWeek}/resume-background-simulation`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ simulationSpeed: 'normal' }),
          }).catch((error) => {
            console.error('[GamePlay] Error resuming background simulations:', error);
          });
        }

        const newState = { ...prev, aiDecisionMaker: newValue, isPaused: false };
        stateRef.current = newState;
        setTimeout(() => scheduleNextPlay(), 0);
        return newState;
      }

      return {
        ...prev,
        aiDecisionMaker: newValue,
      };
    });
  }, [submitDecision, scheduleNextPlay]);

  /**
   * Auto-decide tactical prompts when AI decision maker is active
   */
  useEffect(() => {
    // Don't make decisions if game is over or time has expired
    if (
      state.gameState?.phase === 'game_over' ||
      (state.gameState?.clock?.quarter === 4 && state.gameState?.clock?.timeRemaining <= 0)
    ) {
      return;
    }

    if (
      state.aiDecisionMaker &&
      state.isAwaitingDecision &&
      state.tacticalPrompt &&
      state.gameState
    ) {
      console.log('[GamePlay] AI Decision Maker: Auto-deciding prompt');

      const chosenOption = autoDecideTacticalPrompt(state);

      // Small delay to make it feel natural
      const timer = setTimeout(() => {
        if (chosenOption) submitDecision(chosenOption);
      }, 500);
      return () => clearTimeout(timer);
    }
    return undefined;
  }, [
    state.aiDecisionMaker,
    state.isAwaitingDecision,
    state.tacticalPrompt,
    state.gameState,
    submitDecision,
  ]);

  // Pause/resume background games when waiting for decision
  useEffect(() => {
    const apiUrl = import.meta.env.VITE_API_URL || 'http://localhost:3001/api';
    const currentWeek = state.currentWeek;

    if (!currentWeek) return;

    // Stop polling if game is over
    if (state.gameState?.phase === 'game_over') {
      if (liveStatusIntervalRef.current) {
        console.log('[GamePlay] Stopping live status polling - game over');
        clearInterval(liveStatusIntervalRef.current);
        liveStatusIntervalRef.current = null;
      }
      return;
    }

    // Only pause background games if USER is making the decision (AI is OFF)
    if (state.isAwaitingDecision && !state.aiDecisionMaker) {
      // Pause background games when waiting for USER decision
      fetch(`${apiUrl}/schedule/week/${currentWeek}/pause-background-simulation`, {
        method: 'POST',
      }).catch((error) => {
        console.error('[GamePlay] Error pausing background simulations:', error);
      });
    } else if (state.isPlaying && !state.isPaused && !state.isAwaitingDecision) {
      // Resume background games when decision is made and game is playing
      fetch(`${apiUrl}/schedule/week/${currentWeek}/resume-background-simulation`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ simulationSpeed: 'normal' }),
      }).catch((error) => {
        console.error('[GamePlay] Error resuming background simulations:', error);
      });
    }
  }, [state.isAwaitingDecision, state.isPlaying, state.isPaused, state.currentWeek]);

  // Stop polling immediately when game is over or not playing
  useEffect(() => {
    // Stop polling if game is over or not playing
    if (!state.isPlaying || state.gameState?.phase === 'game_over') {
      if (liveStatusIntervalRef.current) {
        console.log('[GamePlay] Stopping polling - game over or not playing');
        clearInterval(liveStatusIntervalRef.current);
        liveStatusIntervalRef.current = null;
      }
      return;
    }
  }, [state.isPlaying, state.gameState?.phase]);

  // Cleanup: Clear intervals when component unmounts (user navigates away)
  useEffect(() => {
    return () => {
      console.log('[GamePlay] Cleaning up intervals on unmount');
      if (playIntervalRef.current) {
        clearTimeout(playIntervalRef.current);
        playIntervalRef.current = null;
      }
      if (liveStatusIntervalRef.current) {
        clearInterval(liveStatusIntervalRef.current);
        liveStatusIntervalRef.current = null;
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
      if (liveStatusIntervalRef.current) {
        clearInterval(liveStatusIntervalRef.current);
        liveStatusIntervalRef.current = null;
        console.log('[GamePlayProvider] Polling interval cleared');
      }
    };
  }, []);

  // DIVERGENCE from the auth.tsx / franchise.tsx inline-spread convention:
  // the actions object is memoized on the 13 callbacks rather than rebuilt on
  // every render. This is required by the split-context design — the actions
  // context value must keep a stable identity so action-only consumers (e.g.
  // control bars, keyboard shortcuts) never re-render when live game state
  // changes. Rebuilding it inline would defeat the entire point of the split.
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
    ]
  );

  return { state, actions };
}
