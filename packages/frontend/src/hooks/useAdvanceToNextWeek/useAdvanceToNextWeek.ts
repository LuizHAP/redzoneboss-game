/**
 * Drives the post-game flow: simulate the rest of the week, advance the season
 * week, then return to the dashboard. The server saved the game as it was played.
 *
 * The flow itself lives in ./advanceWeekFlow.ts (the game's week → week/:n →
 * simulate → advance-week) so this hook stays a thin
 * state wrapper under the 100-line limit.
 */

import * as React from 'react';

import { runAdvanceWeekFlow } from './advanceWeekFlow';

export interface UseAdvanceToNextWeekParams {
  gameId: string;
  goToDashboard: () => void;
}

export interface UseAdvanceToNextWeekResult {
  advance: () => Promise<void>;
  isAdvancing: boolean;
  advanceMessage: string;
}

export function useAdvanceToNextWeek({
  gameId,
  goToDashboard,
}: UseAdvanceToNextWeekParams): UseAdvanceToNextWeekResult {
  const [isAdvancing, setIsAdvancing] = React.useState(false);
  const [advanceMessage, setAdvanceMessage] = React.useState('');

  const advance = React.useCallback(async () => {
    setIsAdvancing(true);
    await runAdvanceWeekFlow({ gameId, setMessage: setAdvanceMessage, goToDashboard });
  }, [gameId, goToDashboard]);

  return { advance, isAdvancing, advanceMessage };
}
