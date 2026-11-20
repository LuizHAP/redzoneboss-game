'use client';

import { useEffect } from 'react';

import { trackEvent } from '@/lib/analytics/trackEvent';

export function RenewalsViewTracker({ state }: { state: 'open' | 'closed' }) {
  useEffect(() => {
    trackEvent('feature_used', { feature: 'renewals' });
    trackEvent('renewals_viewed', { state });
  }, [state]);

  return null;
}
