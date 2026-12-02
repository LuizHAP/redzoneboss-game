import type { ClosedWeekNoteProps } from './types';

import { aiPlayedFor, LEAGUE_TEXTS } from '@/lib/leagues/leagueMessages';

const WAYS = {
  all_ready: LEAGUE_TEXTS.recapAllReady,
  deadline: LEAGUE_TEXTS.recapDeadline,
  owner: LEAGUE_TEXTS.closedByOwner,
} as const;

export function ClosedWeekNote({ close, seats }: ClosedWeekNoteProps) {
  if (close === null) return null;
  const played = seats
    .filter((seat) => seat.teamId !== null && close.aiTeamIds.includes(seat.teamId))
    .map((seat) => seat.username);
  return (
    <p className="text-[13px] text-muted-foreground" data-testid="closed-week-note">
      {WAYS[close.via]}
      {played.length > 0 ? ` ${aiPlayedFor(played)}` : ''}
    </p>
  );
}
