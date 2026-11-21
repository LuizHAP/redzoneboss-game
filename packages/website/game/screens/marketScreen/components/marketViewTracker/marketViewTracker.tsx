'use client';

import { useEffect, useRef } from 'react';

import type { MarketViewTrackerProps } from './types';

import { trackEvent } from '@/lib/analytics/trackEvent';

export function MarketViewTracker({ tab }: MarketViewTrackerProps) {
  const sent = useRef<string | null>(null);

  useEffect(() => {
    if (sent.current === tab) return;
    if (sent.current === null) trackEvent('feature_used', { feature: 'market' });
    sent.current = tab;
    if (tab === 'trades') trackEvent('feature_used', { feature: 'market.trades' });
    trackEvent('market_viewed', { tab });
  }, [tab]);

  return null;
}
