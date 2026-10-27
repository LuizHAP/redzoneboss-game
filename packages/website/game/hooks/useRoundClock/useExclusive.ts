import * as React from 'react';

/** Runs one call at a time: a press while one is pending does nothing. */
export function useExclusive(): [boolean, (run: () => Promise<void>) => Promise<void>] {
  const [busy, setBusy] = React.useState(false);
  // A ref, not the state, guards re-entry: two presses in one render both see busy false.
  const busyRef = React.useRef(false);

  const exclusive = React.useCallback(async (run: () => Promise<void>) => {
    if (busyRef.current) return;
    busyRef.current = true;
    setBusy(true);
    try {
      await run();
    } finally {
      busyRef.current = false;
      setBusy(false);
    }
  }, []);

  return [busy, exclusive];
}
