'use client';

import { useEffect, useRef } from 'react';

import type { CardOpenedEventProps } from './types';

import { trackEvent } from '@/lib/analytics/trackEvent';

export function CardOpenedEvent({ cardId, isOwner, signedIn }: CardOpenedEventProps) {
  const sent = useRef(false);

  // React runs effects twice in development; the guard keeps it to one opening per page view.
  useEffect(() => {
    if (sent.current) return;
    sent.current = true;
    trackEvent('card_link_opened', { card_id: cardId, is_owner: isOwner, signed_in: signedIn });
  }, [cardId, isOwner, signedIn]);

  return null;
}
