'use client';

import { useEffect, useRef } from 'react';

import { trackEvent } from '@/lib/analytics/trackEvent';

export function GroupsViewTracker() {
  const sent = useRef(false);

  useEffect(() => {
    if (sent.current) return;
    sent.current = true;
    trackEvent('feature_used', { feature: 'groups' });
  }, []);

  return null;
}
