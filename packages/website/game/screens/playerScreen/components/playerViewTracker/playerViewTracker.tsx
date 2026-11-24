'use client';

import { useEffect, useRef } from 'react';

import type { PlayerViewTrackerProps } from './types';

import { trackEvent } from '@/lib/analytics/trackEvent';

export function PlayerViewTracker({ source, position }: PlayerViewTrackerProps) {
  const sent = useRef(false);

  useEffect(() => {
    if (sent.current) return;
    sent.current = true;
    trackEvent('player_page_viewed', { source, position });
    trackEvent('feature_used', { feature: 'player.page' });
  }, [source, position]);

  return null;
}
