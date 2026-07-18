export interface AiTacticalOption {
  id: string;
}

/**
 * Heuristic AI for 4th-down (and similar) tactical decisions: field goal
 * range, short yardage, and game situation (score/time) drive a simple
 * decision tree. Pure function — no React state — so it can run inline from
 * anywhere (the live play loop, the tactical-prompt auto-resolve effect, the
 * AI toggle) without needing to be a hook or carry stale closures.
 */
export function makeAiTacticalDecision(
  isPossessionHome: boolean,
  yardLine: number,
  distance: number,
  myScore: number,
  oppScore: number,
  quarter: number,
  timeRemaining: number,
  availableOptions: AiTacticalOption[]
): string {
  const yardsToEndzone = isPossessionHome ? 100 - yardLine : yardLine;
  const isInFieldGoalRange = yardsToEndzone <= 38; // Within ~55 yard FG range
  const isShortYardage = distance <= 2;
  const isBehind = myScore < oppScore;
  const isLateInGame = quarter >= 4 && timeRemaining < 300; // Under 5 mins in Q4

  // Decision tree
  let chosenOption = 'punt'; // Default
  if (isInFieldGoalRange && availableOptions.some((o) => o.id === 'field_goal')) {
    // In FG range: kick unless very short yardage and behind
    if (isShortYardage && isBehind && isLateInGame) {
      chosenOption = 'go_for_it';
    } else {
      chosenOption = 'field_goal';
    }
  } else if (isShortYardage && (isBehind || yardsToEndzone < 30)) {
    // Short yardage and either behind or close to goal: go for it
    chosenOption = 'go_for_it';
  } else {
    // Default: punt
    chosenOption = 'punt';
  }

  // Fallback to random if chosen option not available
  if (!availableOptions.some((o) => o.id === chosenOption)) {
    const randomOption = availableOptions[Math.floor(Math.random() * availableOptions.length)];
    if (randomOption) chosenOption = randomOption.id;
  }

  return chosenOption;
}
