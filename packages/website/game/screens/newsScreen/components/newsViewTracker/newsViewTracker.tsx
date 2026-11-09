'use client';

import { useEffect, useRef } from 'react';

import type { NewsViewTrackerProps } from './types';

import { trackEvent } from '@/lib/analytics/trackEvent';

export function NewsViewTracker({ source, count }: NewsViewTrackerProps) {
  const sent = useRef(false);

  useEffect(() => {
    if (sent.current) return;
    sent.current = true;
    trackEvent('news_viewed', { source, count });
    trackEvent('feature_used', { feature: 'news' });
  }, [source, count]);

  return null;
}
