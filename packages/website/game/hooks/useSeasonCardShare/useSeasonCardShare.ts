import { useCallback, useState, useSyncExternalStore } from 'react';

import type { SeasonCardRef, SeasonCardShare } from './types';

import { deleteSeasonCard } from '@game/server/actions/seasonCard/deleteSeasonCard';

import type { SeasonCardPlace } from '@/lib/analytics/eventProperties';
import { trackEvent } from '@/lib/analytics/trackEvent';
import { seasonCardShareUrl } from '@/lib/seasonCard/seasonCardLinks';

const noChange = () => () => {};

// The link is built on the address the coach is on, so a local copy opens the local card.
function useOrigin(): string {
  return useSyncExternalStore(
    noChange,
    () => window.location.origin,
    () => ''
  );
}

export function useSeasonCardShare(card: SeasonCardRef, place: SeasonCardPlace): SeasonCardShare {
  const origin = useOrigin();
  const shareUrl = origin === '' ? '' : seasonCardShareUrl(origin, card.id, card.year);

  const copyLink = useCallback(async () => {
    try {
      await navigator.clipboard.writeText(shareUrl);
    } catch {
      return 'refused' as const;
    }
    trackEvent('card_shared', { card_id: card.id, method: 'copy_link', format: null, place });
    return 'copied' as const;
  }, [card.id, place, shareUrl]);

  const trackDownload = useCallback<SeasonCardShare['trackDownload']>(
    (format) => trackEvent('card_shared', { card_id: card.id, method: 'download', format, place }),
    [card.id, place]
  );

  const [isDeleting, setDeleting] = useState(false);
  const deleteCard = useCallback(async () => {
    setDeleting(true);
    try {
      return await deleteSeasonCard({ cardId: card.id, place });
    } finally {
      setDeleting(false);
    }
  }, [card.id, place]);

  return { shareUrl, copyLink, trackDownload, deleteCard, isDeleting };
}
