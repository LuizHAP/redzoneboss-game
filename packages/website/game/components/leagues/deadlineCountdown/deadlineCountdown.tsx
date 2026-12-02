'use client';

import { useEffect, useState } from 'react';

import type { DeadlineCountdownProps } from './types';

import { closesIn, LEAGUE_TEXTS } from '@/lib/leagues/leagueMessages';

const MINUTE_MS = 60_000;

// Ticks from the clock: it never asks the server.
export function DeadlineCountdown({ deadlineAt, closing }: DeadlineCountdownProps) {
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), MINUTE_MS);
    return () => clearInterval(timer);
  }, []);

  if (deadlineAt === null) return null;
  const minutes = Math.ceil((Date.parse(deadlineAt) - now) / MINUTE_MS);
  return (
    <span suppressHydrationWarning className="text-[13px] font-semibold text-muted-foreground">
      {closing || minutes <= 0 ? LEAGUE_TEXTS.closing : closesIn(minutes)}
    </span>
  );
}
