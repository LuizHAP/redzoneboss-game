'use client';

import { useEffect, useRef } from 'react';

import type { InviteOpenedEventProps } from './types';

import { trackEvent } from '@/lib/analytics/trackEvent';

export function InviteOpenedEvent({ signedIn }: InviteOpenedEventProps) {
  const sent = useRef(false);

  useEffect(() => {
    if (sent.current) return;
    sent.current = true;
    trackEvent('group_invite_opened', { signed_in: signedIn });
  }, [signedIn]);

  return null;
}
