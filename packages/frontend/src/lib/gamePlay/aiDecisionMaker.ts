/**
 * AI decision-maker orchestration.
 *
 * Extracted from `GamePlayProvider` so the engine hook only wires the
 * effect/callback plumbing. These are pure functions of a state snapshot —
 * they never call `setState`, so extraction cannot change update ordering.
 *
 * The `makeAiTacticalDecision` import path is intentionally unchanged.
 */

import { makeAiTacticalDecision } from '../makeAiTacticalDecision';
import type { GameEngineState } from './engineState';

/**
 * Read the AI's choice for the currently displayed tactical prompt.
 *
 * Shared by both orchestration paths (the auto-decide effect and the
 * toggle/`submitDecision('auto')` paths). Returns `null` when there is no
 * pending decision to resolve — callers rely on that to avoid re-entering
 * `submitDecision('auto')` in an infinite loop.
 */
function chooseForPrompt(state: GameEngineState): string | null {
  const { gameState, tacticalPrompt } = state;
  if (!gameState || !tacticalPrompt) return null;

  const isPossessionHome = gameState.possession?.isHome ?? true;
  const yardLine = gameState.downAndDistance?.lineOfScrimmage ?? 25;
  const distance = gameState.downAndDistance?.distance ?? 10;
  const myScore = isPossessionHome ? gameState.score.home : gameState.score.away;
  const oppScore = isPossessionHome ? gameState.score.away : gameState.score.home;

  // Use smart AI decision logic instead of random selection
  return makeAiTacticalDecision(
    isPossessionHome,
    yardLine,
    distance,
    myScore,
    oppScore,
    gameState.clock.quarter,
    gameState.clock.timeRemaining,
    tacticalPrompt.options
  );
}

/**
 * Resolve a pending prompt when AI mode is switched on (or when
 * `submitDecision('auto')` is called).
 *
 * No try/catch here — matching the monolith, which only guarded the effect
 * path. Returns `null` if there is nothing pending.
 */
export function resolveAiDecisionOnToggle(state: GameEngineState): string | null {
  return chooseForPrompt(state);
}

/**
 * Resolve the prompt for the auto-decide effect.
 *
 * Never lets a broken AI decision permanently strand the game paused: on
 * failure it falls back to the prompt's first option (verbatim from the
 * monolith's effect).
 */
export function autoDecideTacticalPrompt(state: GameEngineState): string {
  try {
    return chooseForPrompt(state) ?? '';
  } catch (error) {
    console.error('[GamePlay] AI Decision Maker failed, falling back to first option:', error);
    return state.tacticalPrompt?.options[0]?.id ?? '';
  }
}
