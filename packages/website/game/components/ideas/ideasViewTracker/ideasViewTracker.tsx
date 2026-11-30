'use client';

import { useEffect, useRef } from 'react';

import type { IdeasViewTrackerProps } from './types';

import { trackEvent } from '@/lib/analytics/trackEvent';

export function IdeasViewTracker({ ideaCount, votedCount }: IdeasViewTrackerProps) {
  const sent = useRef(false);

  useEffect(() => {
    if (sent.current) return;
    sent.current = true;
    trackEvent('ideas_viewed', { idea_count: ideaCount, voted_count: votedCount });
  }, [ideaCount, votedCount]);

  return null;
}
