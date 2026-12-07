import Link from 'next/link';

import type { LeaderRowProps } from './types';

import { PlayerPhoto } from '@game/components/roster/playerPhoto/playerPhoto';
import { YouChip } from '@game/components/standings/youChip/youChip';
import { TeamMark } from '@game/components/team/teamMark/teamMark';
import { cn } from '@game/lib/utils';

export function LeaderRowLink({
  entry,
  team,
  isOwn,
  href,
  className,
  tabIndex,
}: Omit<LeaderRowProps, 'category' | 'rowRef'> & { className?: string; tabIndex?: number }) {
  const perGame = entry.gamesPlayed > 0 ? (entry.value / entry.gamesPlayed).toFixed(1) : '0.0';
  return (
    <Link
      href={href}
      tabIndex={tabIndex}
      className={cn(
        'flex h-[60px] w-full items-center gap-3 border-t px-4 text-left hover:bg-muted/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring sm:h-14',
        isOwn && 'bg-primary/10',
        className
      )}
    >
      <span className="w-6 shrink-0 font-display font-bold text-muted-foreground">
        {entry.rank ?? '–'}
      </span>
      <PlayerPhoto
        player={{ ...entry, number: 0 }}
        fallback="initials"
        className="text-sm sm:h-9 sm:w-9"
      />
      <span className="flex min-w-0 flex-1 flex-col">
        <span className="flex min-w-0 items-center gap-2">
          <span className="truncate font-semibold">{`${entry.firstName} ${entry.lastName}`}</span>
          {isOwn && <YouChip label="Your player" />}
        </span>
        <span className="flex min-w-0 items-center gap-1.5 text-xs text-muted-foreground">
          {team !== null && <TeamMark team={team} size="xs" className="h-4 w-4" />}
          <span className="truncate">
            {[entry.position, team?.abbreviation, `${entry.gamesPlayed} games`]
              .filter(Boolean)
              .join(' · ')}
          </span>
        </span>
      </span>
      <span className="flex shrink-0 flex-col items-end">
        <span className="font-display text-lg font-bold tabular-nums">{entry.value}</span>
        <span className="text-xs text-muted-foreground">{perGame}/game</span>
      </span>
    </Link>
  );
}
