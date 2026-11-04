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

import { yardsToEndzone } from '../yardsToEndzone';
import type { GameEngineState } from './engineState';
import {
  executeBackendPlay as defaultExecuteBackendPlay,
  type BackendPlayResult,
} from './executeBackendPlay';
import { mergeWeek } from './mergeLiveStatus';
import { readLiveGame } from './readLiveGame';
import { reopenedGameState } from './reopenedGame';
import type { FieldHighlight, TacticalPrompt } from './types';

const isInFieldGoalRangeFrom = (yardsToEndzone: number) =>
  yardsToEndzone + 17 <= FIELD_GOAL.MAX_ATTEMPT_DISTANCE;

const STALE_GAME_MESSAGE = 'This game moved on in another window. Reload the page to continue.';

// The next snap, asked for while the previous one still replays (contracts/prefetch.md).
export interface PrefetchedSnap {
  snap: number | null;
  result: Promise<BackendPlayResult>;
}

export interface EnginePlayContext {
  setState: Dispatch<SetStateAction<GameEngineState>>;
  stateRef: MutableRefObject<GameEngineState>;
  playIntervalRef: MutableRefObject<NodeJS.Timeout | null>;
  playCountRef: MutableRefObject<number>;
  snapRef: MutableRefObject<number | null>;
  prefetchRef?: MutableRefObject<PrefetchedSnap | null>;
  /** Test seam only. Defaults to the real backend call. */
  executeBackendPlay?: typeof defaultExecuteBackendPlay;
}

// Resolves to the highlights of the play it ran, which the next snap waits for: state set here
// only reaches stateRef on the next render, after the caller has already scheduled that snap.
export async function executePlayAsync(
  ctx: EnginePlayContext
): Promise<FieldHighlight[] | undefined> {
  const {
    setState,
    stateRef,
    playIntervalRef,
    playCountRef,
    snapRef,
    prefetchRef,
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

  // Handle game over
  if (currentState.gameState.phase === 'game_over') {
    // Stop the timeout when game is over
    if (playIntervalRef.current) {
      clearTimeout(playIntervalRef.current);
      playIntervalRef.current = null;
    }

    setState((prev) => ({ ...prev, isPlaying: false }));
    return;
  }

  // Check for 4th down auto-punt/FG situations
  const isPossessionHome = currentState.gameState.possession?.isHome ?? true;
  const currentDown = currentState.gameState.downAndDistance?.down ?? 1;
  const isFourthDown = currentDown === 4;

  const possessionTeamId = isPossessionHome ? currentState.homeTeam.id : currentState.awayTeam.id;
  const isUserTeamPossession = possessionTeamId === currentState.userTeamId;

  let tacticalDecision: 'punt' | 'field_goal' | 'go_for_it' | undefined;

  // Taken out of stateRef at once: a second snap before the next render must not send it again
  const pendingDecision = currentState.pendingTacticalDecision;
  if (pendingDecision !== undefined) {
    const { pendingTacticalDecision: _p, ...withoutDecision } = currentState;
    stateRef.current = withoutDecision as GameEngineState;
    setState((prev) => {
      const { pendingTacticalDecision: _q, ...rest } = prev;
      return rest as GameEngineState;
    });
  }

  if (pendingDecision !== undefined && isFourthDown && isUserTeamPossession) {
    tacticalDecision = pendingDecision;
  } else if (isFourthDown) {
    const yardLine = currentState.gameState.downAndDistance?.lineOfScrimmage ?? 25;
    const distance = currentState.gameState.downAndDistance?.distance ?? 10;
    const yardsToGo = yardsToEndzone(yardLine);

    const isInFieldGoalRange = isInFieldGoalRangeFrom(yardsToGo);

    // The server calls the opponent's 4th downs as NFL coaches do, and the user's when the AI
    // decides for them. Otherwise the user's team punts on its own in its own territory unless
    // it is very short.
    const shouldAutoPunt = yardsToGo > 50 && distance > 2;

    if (!isUserTeamPossession || currentState.aiDecisionMaker) {
      tacticalDecision = undefined;
    } else if (shouldAutoPunt) {
      tacticalDecision = 'punt';
    } else {
      setState((prev) => ({
        ...prev,
        isPaused: true,
        isAwaitingDecision: true,
        tacticalPrompt: {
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
                    description: `Attempt a ${yardsToGo + 17}-yard field goal`,
                  },
                ]
              : []),
          ],
        },
      }));
      return;
    }
  }

  // The server calls every other play, going for it included, by down, distance and score.
  let playType: 'auto' | 'punt' | 'field_goal' = 'auto';
  if (tacticalDecision === 'punt') {
    playType = 'punt';
  } else if (tacticalDecision === 'field_goal') {
    playType = 'field_goal';
  }

  // A snap already asked for is this one only when its call is the computer's: the server has
  // played it, so the same snap number with another call would get its answer anyway.
  const prefetched = prefetchRef?.current ?? null;
  if (prefetchRef) prefetchRef.current = null;
  const result =
    prefetched !== null &&
    prefetched.snap === snapRef.current &&
    playType === 'auto' &&
    tacticalDecision === undefined
      ? await prefetched.result
      : await executeBackendPlay(
          currentState.gameState.gameId,
          playType,
          tacticalDecision,
          currentState.homeTeam,
          currentState.awayTeam,
          {
            teamId: isPossessionHome ? currentState.homeTeam.id : currentState.awayTeam.id,
            isHome: isPossessionHome,
          },
          snapRef.current
        );

  if (result.kind === 'game_over') {
    setState((prev) => ({
      ...prev,
      gameState: prev.gameState ? { ...prev.gameState, phase: 'game_over' } : prev.gameState,
    }));
    return;
  }
  // A play the server could not run is never made up here: the game waits for a retry
  if (result.kind === 'failed') {
    setState((prev) => ({ ...prev, isPaused: true, playError: result.message }));
    return;
  }
  if (result.kind === 'stale') {
    const { gameId } = currentState.gameState;
    const { homeTeam, awayTeam } = currentState;
    const saved = await readLiveGame(gameId);
    if (saved === null) {
      setState((prev) => ({ ...prev, isPaused: true, playError: STALE_GAME_MESSAGE }));
      return;
    }
    snapRef.current = saved.nextSnap;
    setState((prev) => ({
      ...prev,
      ...reopenedGameState(gameId, homeTeam, awayTeam, saved, prev.backgroundGames),
    }));
    return;
  }

  snapRef.current = result.nextSnap;

  const { event, outcome, newState, followUpEvents, highlights, week } = result;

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
    if (isPass || isRun) updatedOffenseStats.totalYards += outcome.yardsGained;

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

  if (newPossessionTeamId != null && previousPossessionTeamId !== newPossessionTeamId) {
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

  let tacticalPrompt: TacticalPrompt | null = null;
  if (
    isNextFourthDown &&
    isNextUserTeamPossession &&
    !willAutoPunt &&
    !currentState.isSimulatingInstantly &&
    !currentState.aiDecisionMaker
  ) {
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
                description: `Attempt a ${nextYardsToEndzone + 17}-yard field goal`,
              },
            ]
          : []),
      ],
    };
  }
  const shouldShowPrompt = tacticalPrompt !== null;

  playCountRef.current += 1;

  setState((prev) => ({
    ...prev,
    gameState: updatedNewState,
    plays: [...prev.plays, event, ...followUpEvents],
    lastPlayOutcome: outcome,
    fieldHighlights: highlights,
    backgroundGames: mergeWeek(prev.backgroundGames, week),
    homeTeamStats: newHomeStats,
    awayTeamStats: newAwayStats,
    isAwaitingDecision: shouldShowPrompt,
    tacticalPrompt,
    isPaused: shouldShowPrompt ? true : prev.isPaused,
  }));

  // Off a 4th down the next call is always the computer's, so it can be asked for now and shown
  // after this play's replay; a 4th down waits for the player, as do a pause and the end.
  const gameOver =
    updatedNewState.phase === 'game_over' ||
    (updatedNewState.clock.quarter === 4 && updatedNewState.clock.timeRemaining <= 0);
  if (prefetchRef && !isNextFourthDown && !gameOver && !shouldShowPrompt) {
    prefetchRef.current = {
      snap: result.nextSnap,
      result: executeBackendPlay(
        currentState.gameState.gameId,
        'auto',
        undefined,
        currentState.homeTeam,
        currentState.awayTeam,
        {
          teamId: nextIsPossessionHome ? currentState.homeTeam.id : currentState.awayTeam.id,
          isHome: nextIsPossessionHome,
        },
        result.nextSnap
      ),
    };
  }

  return highlights;
}
