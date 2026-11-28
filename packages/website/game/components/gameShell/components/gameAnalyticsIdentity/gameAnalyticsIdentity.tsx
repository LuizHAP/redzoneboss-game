'use client';

import { useEffect, useRef } from 'react';

import { forgetPlayer, identifyPlayer } from '@game/lib/analytics/gameAnalytics';
import { endPlaySession } from '@game/lib/analytics/playSession/playSessionStore';
import { useAuth } from '@game/lib/auth';

/** Ties the game's analytics to the signed-in account, and lets go of it on sign-out. */
export function GameAnalyticsIdentity() {
  const { user } = useAuth();
  const identified = useRef<string | null>(null);
  const userId = user?.id ?? null;

  useEffect(() => {
    if (userId !== null && identified.current !== userId) {
      identifyPlayer(userId);
    } else if (userId === null && identified.current !== null) {
      // Sent while PostHog still knows the account, so the test-account filter sees it.
      endPlaySession('leave');
      forgetPlayer();
    }
    identified.current = userId;
  }, [userId]);

  return null;
}
