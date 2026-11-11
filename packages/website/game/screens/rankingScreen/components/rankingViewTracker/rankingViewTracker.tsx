'use client';

import { useEffect, useRef } from 'react';

import type { RankingViewTrackerProps } from './types';

import { trackEvent } from '@/lib/analytics/trackEvent';

export function RankingViewTracker({ board, signedIn }: RankingViewTrackerProps) {
  const sentFor = useRef<string | null>(null);

  useEffect(() => {
    if (sentFor.current === board) return;
    sentFor.current = board;
    trackEvent('ranking_viewed', { board, signed_in: signedIn });
    trackEvent('feature_used', { feature: 'ranking' });
  }, [board, signedIn]);

  return null;
}
