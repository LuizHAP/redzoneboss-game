import type { WatchedRound, WatchedScore } from '@endzone/league/services/watchGame/types';
import * as React from 'react';

import { holdAfter } from './roundPace';

/** The round as the screen shows it, and the pause before the next tick so new scores can be read. */
export function useShownRound() {
  const [round, setRound] = React.useState<WatchedRound | null>(null);
  const [feed, setFeed] = React.useState<WatchedScore[]>([]);
  const [justScored, setJustScored] = React.useState<string[]>([]);
  const [hold, setHold] = React.useState(0);
  // The round answers up to its last play's start, which trails the clock asked for: the next tick
  // starts from the clock asked, or the round would crawl a few seconds at a time.
  const [clock, setClock] = React.useState(0);

  const show = React.useCallback((next: WatchedRound, fresh: boolean, asked = 0) => {
    const newest = [...next.scoring].reverse();
    setRound(next);
    setClock(Math.max(next.revealedUntil, Math.min(asked, next.endsAt)));
    setFeed((shown) => (fresh ? newest : [...newest, ...shown]));
    // An opened round answers every score since kickoff; only a tick's or a skip's are new.
    setJustScored(fresh ? [] : next.scoring.map((score) => score.gameId));
    setHold(fresh ? 0 : holdAfter(next.scoring));
  }, []);

  return { round, feed, justScored, hold, clock, show };
}
