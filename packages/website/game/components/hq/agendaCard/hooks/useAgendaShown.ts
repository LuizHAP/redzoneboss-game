import { useEffect, useRef } from 'react';

import type { AgendaShownInput } from '../types';

import { trackEvent } from '@/lib/analytics/trackEvent';

const seenReads = new Set<string>();

// Next hides the Central in an Activity between visits: the hide runs the cleanup below, so the
// next visit starts over, and a read seen before (the back button) is never sent again.
export function useAgendaShown(input: AgendaShownInput): void {
  const latest = useRef(input);
  const sentWeek = useRef<number | null>(null);
  useEffect(() => {
    latest.current = input;
  });
  useEffect(
    () => () => {
      sentWeek.current = null;
    },
    []
  );

  const { week, readId } = input;
  useEffect(() => {
    const fresh = !seenReads.has(readId);
    seenReads.add(readId);
    if (sentWeek.current === null ? !fresh : sentWeek.current === week) return;
    sentWeek.current = week;
    const { agenda } = latest.current;
    trackEvent('agenda_shown', {
      item_count: agenda.items.length,
      pending_count: agenda.pendingCount,
      top_item: agenda.items[0]?.type ?? null,
      first_game: agenda.items.some((item) => item.type === 'first_game'),
      week,
    });
  }, [readId, week]);
}
