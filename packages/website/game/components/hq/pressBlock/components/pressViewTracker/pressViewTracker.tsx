'use client';

import { useEffect, useRef } from 'react';

import type { PressViewTrackerProps } from './types';

import { trackEvent } from '@/lib/analytics/trackEvent';

export function PressViewTracker({ questionId, kind }: PressViewTrackerProps) {
  const seen = useRef(new Set<string>());

  useEffect(() => {
    if (seen.current.has(questionId)) return;
    seen.current.add(questionId);
    trackEvent('press_question_viewed', { kind });
  }, [questionId, kind]);

  return null;
}
