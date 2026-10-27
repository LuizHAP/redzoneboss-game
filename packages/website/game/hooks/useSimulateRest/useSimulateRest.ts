import * as React from 'react';

import { simulateRestLoop } from './simulateRestLoop';
import type { UseSimulateRestParams, UseSimulateRestResult } from './types';

export function useSimulateRest({
  totalWeeks,
  onFinished,
}: UseSimulateRestParams): UseSimulateRestResult {
  const [isSimulating, setIsSimulating] = React.useState(false);
  const [progress, setProgress] = React.useState('');
  const [failure, setFailure] = React.useState<string | null>(null);
  // A ref, not the state, guards re-entry: two presses in one render both see isSimulating false.
  const runningRef = React.useRef(false);
  const failedWeekRef = React.useRef<number | null>(null);

  const simulateRest = React.useCallback(
    async (week: number) => {
      if (runningRef.current) return;
      runningRef.current = true;
      setIsSimulating(true);
      setFailure(null);
      try {
        const outcome = await simulateRestLoop({ week, totalWeeks, setProgress });
        if (outcome.kind === 'failed') {
          failedWeekRef.current = outcome.week;
          setFailure(outcome.message);
        } else {
          failedWeekRef.current = null;
          onFinished();
        }
      } finally {
        runningRef.current = false;
        setIsSimulating(false);
      }
    },
    [totalWeeks, onFinished]
  );

  const retry = React.useCallback(async () => {
    if (failedWeekRef.current !== null) await simulateRest(failedWeekRef.current);
  }, [simulateRest]);

  return { simulateRest, retry, isSimulating, progress, failure };
}
