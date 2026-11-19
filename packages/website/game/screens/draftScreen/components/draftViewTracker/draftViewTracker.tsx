'use client';

import type { DraftState } from '@endzone/shared/types/draft';
import { useEffect, useRef } from 'react';

import { trackEvent } from '@/lib/analytics/trackEvent';

export function DraftViewTracker({ state }: { state: DraftState }) {
  const sent = useRef<DraftState | null>(null);

  useEffect(() => {
    if (sent.current === state) return;
    if (sent.current === null) trackEvent('feature_used', { feature: 'draft' });
    sent.current = state;
    trackEvent('draft_viewed', { state });
  }, [state]);

  return null;
}
