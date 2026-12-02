'use client';

import { useEffect, useRef } from 'react';

import { trackEvent } from '@/lib/analytics/trackEvent';

export function LeagueViewTracker() {
  const sent = useRef(false);

  useEffect(() => {
    if (sent.current) return;
    sent.current = true;
    trackEvent('feature_used', { feature: 'friends_league' });
  }, []);

  return null;
}
