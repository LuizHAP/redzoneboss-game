/**
 * Drives the advance flow: simulate the rest of the week, then advance the season week. The
 * server saved the user's game as it was played.
 *
 * The flow itself lives in ./advanceWeekFlow.ts (the game's week → week/:n →
 * simulate → advance-week) so this hook stays a thin
 * state wrapper under the 100-line limit.
 */

import * as React from 'react';

import { runAdvanceWeekFlow } from './advanceWeekFlow';
import type { AdvanceWeekStart, UseAdvanceToNextWeekResult } from './types';

export function useAdvanceToNextWeek(): UseAdvanceToNextWeekResult {
  const [isAdvancing, setIsAdvancing] = React.useState(false);
  const [advanceMessage, setAdvanceMessage] = React.useState('');
  const [failure, setFailure] = React.useState<string | null>(null);
  // A ref, not the state, guards re-entry: two presses in one render both see isAdvancing false.
  const runningRef = React.useRef(false);

  const advance = React.useCallback(async (start: AdvanceWeekStart) => {
    if (runningRef.current) return null;
    runningRef.current = true;
    setIsAdvancing(true);
    setFailure(null);

    try {
      const result = await runAdvanceWeekFlow({ start, setMessage: setAdvanceMessage });
      if (!result.ok) setFailure(result.message);
      return result;
    } finally {
      runningRef.current = false;
      setIsAdvancing(false);
    }
  }, []);

  return { advance, isAdvancing, advanceMessage, failure };
}
