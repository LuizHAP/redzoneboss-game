'use client';

import { useEffect, useRef } from 'react';

import type { JobViewTrackerProps } from './types';

import { trackEvent } from '@/lib/analytics/trackEvent';

export function JobViewTracker({ source, status }: JobViewTrackerProps) {
  const sent = useRef(false);

  useEffect(() => {
    if (sent.current) return;
    sent.current = true;
    trackEvent('job_status_viewed', { source, status });
    if (source === 'job_page') trackEvent('feature_used', { feature: 'job_security' });
  }, [source, status]);

  return null;
}
