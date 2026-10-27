import * as React from 'react';

import { stepOf, TICK_MS } from './roundPace';
import type { RoundClosed, RoundSpeed, UseRoundClockParams, UseRoundClockResult } from './types';
import { useExclusive } from './useExclusive';
import { useShownRound } from './useShownRound';

import { watchRound } from '@game/server/actions/watch/watchRound';
import { watchRoundToEnd } from '@game/server/actions/watch/watchRoundToEnd';
import { watchTick } from '@game/server/actions/watch/watchTick';

export function useRoundClock({ week }: UseRoundClockParams): UseRoundClockResult {
  const { round, feed, justScored, hold, clock, show } = useShownRound();
  const [closed, setClosed] = React.useState<RoundClosed | null>(null);
  const [speed, setSpeed] = React.useState<RoundSpeed>(1);
  const [paused, setPaused] = React.useState(false);
  const [failure, setFailure] = React.useState<string | null>(null);
  const [skipping, exclusiveSkip] = useExclusive();
  const [openingNext, exclusiveOpenNext] = useExclusive();
  const opening = React.useRef(false);

  const open = React.useCallback(
    async (openWeek: number) => {
      const answer = await watchRound({ week: openWeek }).catch(() => null);
      if (answer === null) setClosed({ kind: 'refused', message: 'The round could not open.' });
      else if (!answer.ok)
        setClosed({ kind: 'refused', message: answer.message ?? 'Nothing to watch' });
      else if (answer.data.kind === 'seasonComplete') setClosed({ kind: 'seasonComplete' });
      else show(answer.data.round, true);
    },
    [show]
  );

  React.useEffect(() => {
    // StrictMode runs effects twice; the round opens once.
    if (opening.current) return;
    opening.current = true;
    void open(week);
  }, [open, week]);

  React.useEffect(() => {
    if (round === null || round.complete || paused || skipping || failure !== null) return;
    const timer = setTimeout(() => {
      const until = clock + stepOf(speed);
      void watchTick({ week: round.week, until })
        .then((answer) => {
          if (answer.ok) show(answer.data, false, until);
          else setFailure(answer.message ?? 'The round stopped.');
        })
        .catch(() => setFailure('The round stopped.'));
    }, TICK_MS + hold);
    return () => clearTimeout(timer);
  }, [round, clock, paused, skipping, failure, speed, hold, show]);

  const skipToEnd = React.useCallback(
    () =>
      exclusiveSkip(async () => {
        if (round === null) return;
        const answer = await watchRoundToEnd({ week: round.week }).catch(() => null);
        if (answer?.ok === true) show(answer.data, false);
        else setFailure(answer?.message ?? 'The round stopped.');
      }),
    [exclusiveSkip, round, show]
  );

  const watchNextRound = React.useCallback(
    () =>
      exclusiveOpenNext(async () => {
        if (round !== null) await open(round.week);
      }),
    [exclusiveOpenNext, open, round]
  );

  const retry = React.useCallback(() => setFailure(null), []);

  return {
    round,
    feed,
    justScored,
    closed,
    speed,
    setSpeed,
    paused,
    setPaused,
    failure,
    retry,
    skipToEnd,
    skipping,
    watchNextRound,
    openingNext,
  };
}
