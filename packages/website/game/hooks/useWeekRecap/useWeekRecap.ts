import type { HubWeekRecap } from '@endzone/shared/types/hub';
import { useSearchParams } from 'next/navigation';
import * as React from 'react';

import { recapOutcome } from './recapOutcome';
import type { UseWeekRecapResult } from './types';

import { trackEvent } from '@/lib/analytics/trackEvent';

// The App Router follows replaceState without rendering the page again on the server, and the
// next refresh or reload then asks for no recap.
function dropRecapFromAddress() {
  const url = new URL(window.location.href);
  url.searchParams.delete('recap');
  url.searchParams.delete('from');
  window.history.replaceState(null, '', `${url.pathname}${url.search}${url.hash}`);
}

export function useWeekRecap(recap: HubWeekRecap | null, teamId: string): UseWeekRecapResult {
  const fromGame = useSearchParams().get('from') === 'game';
  const [closedWeek, setClosedWeek] = React.useState<number | null>(null);
  const sentWeek = React.useRef<number | null>(null);
  const open = recap !== null && recap.week !== closedWeek;

  React.useEffect(() => {
    if (!open || sentWeek.current === recap.week) return;
    sentWeek.current = recap.week;
    trackEvent('week_recap_viewed', {
      week: recap.week,
      playoff_round: recap.playoffRound,
      via: fromGame ? 'live_game' : 'card',
      outcome: recapOutcome(recap, teamId),
    });
  }, [open, recap, teamId, fromGame]);

  const close = React.useCallback(() => {
    if (recap === null) return;
    setClosedWeek(recap.week);
    dropRecapFromAddress();
  }, [recap]);

  return { recap, open, close };
}
