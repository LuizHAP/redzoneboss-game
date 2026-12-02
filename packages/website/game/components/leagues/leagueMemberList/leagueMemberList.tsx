import type { LeagueMemberListProps } from './types';

import { LEAGUE_TEXTS } from '@/lib/leagues/leagueMessages';

export function LeagueMemberList({ seats, clubs, showReady }: LeagueMemberListProps) {
  const nameOf = new Map(clubs.map((club) => [club.teamId, club.name]));
  return (
    <ul className="divide-y rounded-lg border bg-card">
      {seats.map((seat) => (
        <li key={seat.username} className="flex items-center gap-3 px-4 py-2.5 text-sm">
          <span className="font-semibold">
            {seat.username}
            {seat.you ? ' (você)' : ''}
          </span>
          <span className="min-w-0 flex-1 truncate text-muted-foreground">
            {seat.teamId === null ? LEAGUE_TEXTS.noClub : (nameOf.get(seat.teamId) ?? seat.teamId)}
          </span>
          {showReady && seat.ready !== null && (
            <span className="text-xs font-semibold uppercase text-muted-foreground">
              {seat.ready || seat.outOfPlayoffs ? LEAGUE_TEXTS.readyState : LEAGUE_TEXTS.waiting}
            </span>
          )}
        </li>
      ))}
    </ul>
  );
}
