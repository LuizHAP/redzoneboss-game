/**
 * executePlayAsync — the play-resolution loop.
 *
 * Extracted VERBATIM from `GamePlayProvider.executePlayAsync`. The engine hook
 * passes its `setState` updater and refs in via `EnginePlayContext`, so the
 * call site, the `setState` call order, and every `fetch()` stay exactly as
 * they were in the monolith. This is a pure move behind a parameter — do not
 * reorder the `setState` calls below, their interleaving with the awaited
 * backend call is what keeps the pause/decision handshake correct.
 *
 * `executeBackendPlay` is injectable purely so the co-located test can drive a
 * deterministic play; production always uses the real implementation.
 */

import { FIELD_GOAL } from '@endzone/shared/constants/nfl.constants';
import type { GamePhase } from '@endzone/shared/types/simulation';
import type { Dispatch, MutableRefObject, SetStateAction } from 'react';

import { makeAiTacticalDecision } from '../makeAiTacticalDecision';
import { yardsToEndzone } from '../yardsToEndzone';
import type { GameEngineState } from './engineState';
import { executeBackendPlay as defaultExecuteBackendPlay } from './executeBackendPlay';
import { generateMockPlay } from './generateMockPlay';
import type { TacticalPrompt } from './types';

const isInFieldGoalRangeFrom = (yardsToEndzone: number) =>
  yardsToEndzone + 17 <= FIELD_GOAL.MAX_ATTEMPT_DISTANCE;

export interface EnginePlayContext {
  setState: Dispatch<SetStateAction<GameEngineState>>;
  stateRef: MutableRefObject<GameEngineState>;
  playIntervalRef: MutableRefObject<NodeJS.Timeout | null>;
  playCountRef: MutableRefObject<number>;
  liveStatusIntervalRef: MutableRefObject<NodeJS.Timeout | null>;
  backgroundGamesResumedRef: MutableRefObject<boolean>;
  /** Test seam only. Defaults to the real backend call. */
  executeBackendPlay?: typeof defaultExecuteBackendPlay;
}

export async function executePlayAsync(ctx: EnginePlayContext): Promise<void> {
  const {
    setState,
    stateRef,
    playIntervalRef,
    playCountRef,
    liveStatusIntervalRef,
    backgroundGamesResumedRef,
    executeBackendPlay = defaultExecuteBackendPlay,
  } = ctx;

  // Get current state from ref for immediate access
  const currentState = stateRef.current;

  if (!currentState.gameState || !currentState.homeTeam || !currentState.awayTeam) {
    return;
  }

  // Don't execute plays if game is paused (waiting for decision)
  if (currentState.isPaused || currentState.isAwaitingDecision) {
    return;
  }

  // Check if time has expired (4th quarter, 0 seconds remaining)
  if (
    currentState.gameState.clock?.quarter === 4 &&
    currentState.gameState.clock.timeRemaining <= 0
  ) {
    console.log('[GamePlay] Time expired in Q4, ending game');
    setState((prev) => ({
      ...prev,
      gameState: prev.gameState
        ? {
            ...prev.gameState,
            phase: 'game_over' as GamePhase,
          }
        : null,
      isPlaying: false,
    }));
    return;
  }

  // Resume background games on first play after kickoff (if game is playing and not simulating instantly)
  if (
    !backgroundGamesResumedRef.current &&
    currentState.isPlaying &&
    !currentState.isPaused &&
    !currentState.isSimulatingInstantly
  ) {
    backgroundGamesResumedRef.current = true;
    const apiUrl = import.meta.env.VITE_API_URL || 'http://localhost:3001/api';
    fetch(`${apiUrl}/schedule/week/${currentState.currentWeek}/resume-background-simulation`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ simulationSpeed: 'normal' }),
    })
      .then(() => {
        console.log('[GamePlay] Background games resumed after kickoff');
      })
      .catch((err) => {
        console.error('[GamePlay] Failed to resume background games:', err);
      });
  }

  // Handle game over
  if (currentState.gameState.phase === 'game_over') {
    // Stop the timeout when game is over
    if (playIntervalRef.current) {
      clearTimeout(playIntervalRef.current);
      playIntervalRef.current = null;
    }

    // Stop the live status polling when game is over
    if (liveStatusIntervalRef.current) {
      clearInterval(liveStatusIntervalRef.current);
      liveStatusIntervalRef.current = null;
    }

    // Log current state of all background games
    console.log('=== GAME OVER - BACKGROUND GAMES STATUS ===');
    console.log(`User's game finished. Week ${currentState.currentWeek}`);
    console.log(`Background games status (${currentState.backgroundGames.length} games):`);
    currentState.backgroundGames.forEach((game, index) => {
      console.log(
        `  [${index + 1}] ${game.awayTeamAbbr} @ ${game.homeTeamAbbr}: ${game.awayScore}-${game.homeScore} | Status: ${game.status} | Q${game.quarter || '?'} ${game.timeRemaining ? `${Math.floor(game.timeRemaining / 60)}:${(game.timeRemaining % 60).toString().padStart(2, '0')}` : 'N/A'}`
      );
    });
    console.log('==========================================');

    // Accelerate background simulation to finish quickly
    const apiUrl = import.meta.env.VITE_API_URL || 'http://localhost:3001/api';
    if (currentState.currentWeek > 0) {
      fetch(
        `${apiUrl}/schedule/week/${currentState.currentWeek}/accelerate-background-simulation`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ simulationSpeed: 'very_fast' }),
        }
      )
        .then((res) => res.json())
        .then((data) => {
          console.log('[GamePlay] Background simulation accelerated to fast speed:', data);
        })
        .catch((err) => {
          console.error('[GamePlay] Failed to accelerate background simulation:', err);
        });
    }

    setState((prev) => ({ ...prev, isPlaying: false }));
    return;
  }

  // Check for 4th down auto-punt/FG situations
  const isPossessionHome = currentState.gameState.possession?.isHome ?? true;
  const currentDown = currentState.gameState.downAndDistance?.down ?? 1;
  const isFourthDown = currentDown === 4;

  let tacticalDecision: 'punt' | 'field_goal' | 'go_for_it' | undefined;

  // Check if there's a pending tactical decision from user input
  if (currentState.pendingTacticalDecision) {
    tacticalDecision = currentState.pendingTacticalDecision;
    // Clear the pending decision
    setState((prev) => {
      const { pendingTacticalDecision: _p, ...rest } = prev;
      return rest as GameEngineState;
    });
  } else if (isFourthDown) {
    const yardLine = currentState.gameState.downAndDistance?.lineOfScrimmage ?? 25;
    const distance = currentState.gameState.downAndDistance?.distance ?? 10;
    const possessionTeamId = isPossessionHome
      ? currentState.homeTeam?.id
      : currentState.awayTeam?.id;
    const isUserTeamPossession = possessionTeamId === currentState.userTeamId;
    const yardsToGo = yardsToEndzone(yardLine);

    const isInFieldGoalRange = isInFieldGoalRangeFrom(yardsToGo);

    // The server calls the opponent's 4th downs as NFL coaches do. The user's team punts on
    // its own in its own territory unless it is very short.
    const shouldAutoPunt = yardsToGo > 50 && distance > 2;

    if (!isUserTeamPossession) {
      tacticalDecision = undefined;
    } else if (shouldAutoPunt) {
      tacticalDecision = 'punt';
    } else {
      // User's team, in "go for it" situation.
      const promptOptions = [
        { id: 'go_for_it', label: 'Go for it', description: 'Try to convert the 4th down' },
        { id: 'punt', label: 'Punt', description: 'Punt the ball to the other team' },
        ...(isInFieldGoalRange
          ? [
              {
                id: 'field_goal',
                label: 'Field Goal',
                description: `Attempt a ${yardsToGo + 17}-yard field goal`,
              },
            ]
          : []),
      ];

      if (currentState.aiDecisionMaker) {
        // AI mode is already on: resolve inline, never pause the loop. This is a
        // safety net — the look-ahead in executePlayAsync's setState below should
        // already have set pendingTacticalDecision for this exact play.
        const myScore = isPossessionHome
          ? currentState.gameState.score.home
          : currentState.gameState.score.away;
        const oppScore = isPossessionHome
          ? currentState.gameState.score.away
          : currentState.gameState.score.home;
        tacticalDecision = makeAiTacticalDecision(
          yardLine,
          distance,
          myScore,
          oppScore,
          currentState.gameState.clock.quarter,
          currentState.gameState.clock.timeRemaining,
          promptOptions
        ) as 'punt' | 'field_goal' | 'go_for_it';
      } else {
        // Show prompt and wait for the user's explicit decision.
        setState((prev) => ({
          ...prev,
          isPaused: true,
          isAwaitingDecision: true,
          tacticalPrompt: {
            type: 'fourth_down',
            message: `4th Down Decision${isInFieldGoalRange ? ' (Field Goal Range)' : ''}`,
            options: promptOptions,
          },
        }));
        return; // Stop execution, waiting for user decision
      }
    }
  }

  // The server calls every other play, going for it included, by down, distance and score.
  let playType: 'auto' | 'punt' | 'field_goal' = 'auto';
  if (tacticalDecision === 'punt') {
    playType = 'punt';
  } else if (tacticalDecision === 'field_goal') {
    playType = 'field_goal';
  }

  // Call backend API with team information
  const result = await executeBackendPlay(
    currentState.gameState.gameId,
    playType,
    tacticalDecision,
    currentState.homeTeam,
    currentState.awayTeam,
    {
      teamId: isPossessionHome ? currentState.homeTeam.id : currentState.awayTeam.id,
      isHome: isPossessionHome,
    }
  );

  if (!result) {
    console.error('[GamePlay] Backend play execution failed, falling back to mock');
    // Fallback to mock generation if backend fails
    const { event, outcome, newState } = generateMockPlay(
      currentState.gameState,
      playCountRef.current,
      currentState.homeTeam.id,
      currentState.awayTeam.id,
      currentState.homeTeam,
      currentState.awayTeam
    );

    playCountRef.current += 1;

    // Update stats
    let newHomeStats = currentState.homeTeamStats;
    let newAwayStats = currentState.awayTeamStats;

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
        rushingAttempts: !isPass ? offenseStats.rushingAttempts + 1 : offenseStats.rushingAttempts,
        rushingTouchdowns:
          isRun && isTD ? offenseStats.rushingTouchdowns + 1 : offenseStats.rushingTouchdowns,
        receivingTouchdowns:
          isPass && isTD ? offenseStats.receivingTouchdowns + 1 : offenseStats.receivingTouchdowns,
        firstDowns: outcome.isFirstDown ? offenseStats.firstDowns + 1 : offenseStats.firstDowns,
      };

      if (isPossessionHome) {
        newHomeStats = updatedOffenseStats;
      } else {
        newAwayStats = updatedOffenseStats;
      }
    }

    // Track possessions
    const previousPossessionTeamId = currentState.gameState.possession?.teamId;
    const newPossessionTeamId = newState.possession?.teamId;

    if (newPossessionTeamId && previousPossessionTeamId !== newPossessionTeamId) {
      if (newPossessionTeamId === currentState.homeTeam?.id && newHomeStats) {
        newHomeStats = { ...newHomeStats, possessions: newHomeStats.possessions + 1 };
      } else if (newAwayStats) {
        newAwayStats = { ...newAwayStats, possessions: newAwayStats.possessions + 1 };
      }
    }

    setState((prev) => ({
      ...prev,
      gameState: newState,
      plays: [...prev.plays, event],
      lastPlayOutcome: outcome,
      homeTeamStats: newHomeStats,
      awayTeamStats: newAwayStats,
    }));

    return;
  }

  const { event, outcome, newState, followUpEvents, highlights } = result;

  // Update stats from backend result
  let newHomeStats = currentState.homeTeamStats;
  let newAwayStats = currentState.awayTeamStats;

  if (newHomeStats && newAwayStats && event.details.result === 'penalty') {
    // A foul that cost yards was on the offense; one that gained yards, on the defense.
    const penalizedIsHome = outcome.yardsGained < 0 ? isPossessionHome : !isPossessionHome;
    const penalized = penalizedIsHome ? newHomeStats : newAwayStats;
    const charged = {
      ...penalized,
      penalties: penalized.penalties + 1,
      penaltyYards: penalized.penaltyYards + Math.abs(outcome.yardsGained),
    };
    if (penalizedIsHome) {
      newHomeStats = charged;
    } else {
      newAwayStats = charged;
    }
  } else if (newHomeStats && newAwayStats) {
    // The backend sends the play's result and points, not a scoringType. A takeaway or punt
    // run back for a score is saved under the offense but scored by the other team.
    const result = event.details.result;
    const playedType = String(event.details.playType);
    const isPass = ['pass', 'screen', 'play_action'].includes(playedType);
    const isRun = ['run', 'draw', 'qb_sneak'].includes(playedType);
    const isTD = result === 'touchdown';
    const isFieldGoal = event.details.playType === 'field_goal';
    const isPunt = event.details.playType === 'punt';
    const isReturnTD =
      outcome.isScoring &&
      (result === 'interception' || result === 'fumble' || result === 'return_touchdown');
    const isSack = event.details.isSack === true;
    const isGiveaway = result === 'interception' || result === 'fumble';

    const updatedOffenseStats = isPossessionHome ? { ...newHomeStats } : { ...newAwayStats };

    updatedOffenseStats.totalPlays += 1;
    updatedOffenseStats.totalYards += outcome.yardsGained;

    if (isPass && isSack) {
      updatedOffenseStats.sacksAllowed += 1;
    } else if (isPass) {
      updatedOffenseStats.passingAttempts += 1;
      // A catch knocked loose is still a completion
      if (result === 'complete' || result === 'touchdown' || result === 'fumble') {
        updatedOffenseStats.passingCompletions += 1;
      }
      updatedOffenseStats.passingYards += outcome.yardsGained;
      if (isTD) {
        updatedOffenseStats.passingTouchdowns += 1;
        updatedOffenseStats.receivingTouchdowns += 1;
      }
    } else if (isRun) {
      updatedOffenseStats.rushingAttempts += 1;
      updatedOffenseStats.rushingYards += outcome.yardsGained;
      if (isTD) {
        updatedOffenseStats.rushingTouchdowns += 1;
      }
    } else if (isPunt) {
      updatedOffenseStats.punts += 1;
    } else if (isFieldGoal) {
      updatedOffenseStats.fieldGoalAttempts += 1;
      if (result === 'field_goal' || result === 'field_goal_good') {
        updatedOffenseStats.fieldGoalsMade += 1;
      }
    }

    if (outcome.isFirstDown) {
      updatedOffenseStats.firstDowns += 1;
    }
    if (isGiveaway) {
      updatedOffenseStats.turnovers += 1;
    }

    if (isPossessionHome) {
      newHomeStats = updatedOffenseStats;
    } else {
      newAwayStats = updatedOffenseStats;
    }

    if (isReturnTD) {
      const returning = isPossessionHome ? newAwayStats : newHomeStats;
      const credited = { ...returning, returnTouchdowns: returning.returnTouchdowns + 1 };
      if (isPossessionHome) {
        newAwayStats = credited;
      } else {
        newHomeStats = credited;
      }
    }
  }

  // Track possessions
  const previousPossessionTeamId = currentState.gameState.possession?.teamId;
  const newPossessionTeamId = newState.possession?.teamId;

  if (newPossessionTeamId && previousPossessionTeamId !== newPossessionTeamId) {
    if (newPossessionTeamId === currentState.homeTeam?.id && newHomeStats) {
      newHomeStats = { ...newHomeStats, possessions: newHomeStats.possessions + 1 };
    } else if (newAwayStats) {
      newAwayStats = { ...newAwayStats, possessions: newAwayStats.possessions + 1 };
    }
  }

  // Check for quarter change
  const updatedNewState = { ...newState };
  if (updatedNewState.clock.timeRemaining <= 0 && updatedNewState.clock.quarter < 4) {
    updatedNewState.clock.quarter = (updatedNewState.clock.quarter + 1) as 1 | 2 | 3 | 4;
    updatedNewState.clock.timeRemaining = 900;
  }

  // Check for next 4th down prompt
  const nextDown = updatedNewState.downAndDistance?.down ?? 1;
  const isNextFourthDown = nextDown === 4;
  const nextYardLine = updatedNewState.downAndDistance?.lineOfScrimmage ?? 25;
  const nextDistance = updatedNewState.downAndDistance?.distance ?? 10;

  const nextIsPossessionHome = updatedNewState.possession?.isHome ?? true;
  const nextPossessionTeamId = nextIsPossessionHome
    ? currentState.homeTeam?.id
    : currentState.awayTeam?.id;
  const isNextUserTeamPossession = nextPossessionTeamId === currentState.userTeamId;

  const nextYardsToEndzone = yardsToEndzone(nextYardLine);
  const isInFieldGoalRange = isInFieldGoalRangeFrom(nextYardsToEndzone);
  const willAutoPunt = !isNextUserTeamPossession || (nextYardsToEndzone > 50 && nextDistance > 2);

  let shouldShowPrompt = false;
  let tacticalPrompt: TacticalPrompt | null = null;
  let aiResolvedDecision: 'punt' | 'field_goal' | 'go_for_it' | undefined;

  if (
    isNextFourthDown &&
    isNextUserTeamPossession &&
    !willAutoPunt &&
    !currentState.isSimulatingInstantly
  ) {
    const fieldGoalDistance = nextYardsToEndzone + 17;
    const promptOptions = [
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
    ];

    if (currentState.aiDecisionMaker) {
      // AI mode is already on: resolve the decision right now instead of pausing
      // and waiting for a separate effect to catch up. isPaused must only ever be
      // set by a deliberate user action (see docs/BACKLOG.md).
      const myScore = nextIsPossessionHome
        ? updatedNewState.score.home
        : updatedNewState.score.away;
      const oppScore = nextIsPossessionHome
        ? updatedNewState.score.away
        : updatedNewState.score.home;
      aiResolvedDecision = makeAiTacticalDecision(
        nextYardLine,
        nextDistance,
        myScore,
        oppScore,
        updatedNewState.clock.quarter,
        updatedNewState.clock.timeRemaining,
        promptOptions
      ) as 'punt' | 'field_goal' | 'go_for_it';
    } else {
      shouldShowPrompt = true;
      tacticalPrompt = {
        type: 'fourth_down',
        message: `4th Down Decision${isInFieldGoalRange ? ' (Field Goal Range)' : ''}`,
        options: promptOptions,
      };
    }
  }

  playCountRef.current += 1;

  setState((prev) => ({
    ...prev,
    gameState: updatedNewState,
    plays: [...prev.plays, event, ...followUpEvents],
    lastPlayOutcome: outcome,
    fieldHighlights: highlights,
    homeTeamStats: newHomeStats,
    awayTeamStats: newAwayStats,
    isAwaitingDecision: shouldShowPrompt,
    tacticalPrompt,
    isPaused: shouldShowPrompt ? true : prev.isPaused,
    ...(aiResolvedDecision ? { pendingTacticalDecision: aiResolvedDecision } : {}),
  }));
}
