import type { LeaderRowProps } from './types';

import { YouChip } from '@game/components/standings/youChip/youChip';
import { TeamMark } from '@game/components/team/teamMark/teamMark';
import { cn } from '@game/lib/utils';

export function LeaderRow({ player, rank, category, isOwn, onPlayerClick }: LeaderRowProps) {
  const value = Number(player[category.statKey] ?? 0);
  const perGame =
    category.key.includes('Yards') && player.gamesPlayed > 0
      ? (value / player.gamesPlayed).toFixed(1)
      : null;
  const content = (
    <>
      <span className="w-6 shrink-0 font-display font-bold text-muted-foreground">{rank}</span>
      <TeamMark
        team={{
          city: player.teamCity ?? '',
          name: player.teamName ?? '',
          abbreviation: player.teamAbbreviation ?? '',
          primaryColor: player.teamPrimaryColor ?? '#666666',
          secondaryColor: player.teamSecondaryColor ?? '#666666',
        }}
        size="xs"
        className="h-6 w-6"
      />
      <span className="flex min-w-0 flex-1 flex-col">
        <span className="flex min-w-0 items-center gap-2">
          <span className="truncate font-semibold">{player.playerName}</span>
          {isOwn && <YouChip label="Your player" />}
        </span>
        <span className="truncate text-xs text-muted-foreground">
          {[
            player.position,
            player.teamAbbreviation ?? player.teamCity,
            `${player.gamesPlayed} games`,
          ]
            .filter(Boolean)
            .join(' · ')}
        </span>
      </span>
      <span className="flex shrink-0 flex-col items-end">
        <span className="font-display text-lg font-bold tabular-nums">{value}</span>
        {perGame !== null && <span className="text-xs text-muted-foreground">{perGame}/game</span>}
      </span>
    </>
  );
  const rowClass = cn(
    'flex min-h-[52px] w-full items-center gap-3 px-4 py-1.5 text-left',
    isOwn && 'bg-primary/10'
  );

  return (
    <li className="border-t">
      {onPlayerClick ? (
        <button
          type="button"
          onClick={() => onPlayerClick(player.playerId)}
          className={cn(
            rowClass,
            'hover:bg-muted/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring'
          )}
        >
          {content}
        </button>
      ) : (
        <div className={rowClass}>{content}</div>
      )}
    </li>
  );
}
