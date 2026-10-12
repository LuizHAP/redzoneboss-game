import type { UpNextProps } from './types';

import { TeamMark } from '@game/components/team/teamMark/teamMark';
import { gameDateLabel } from '@game/lib/career/gameDateLabel';
import { matchupSides } from '@game/lib/career/matchupSides';
import { recordLabel } from '@game/lib/career/recordLabel';
import { teamFullName } from '@game/lib/teamNames/teamNames';

export function UpNext({ game, teamId }: UpNextProps) {
  const { opponent, isHome } = matchupSides(game, teamId);

  return (
    <div className="flex items-center gap-3 rounded-md border p-3">
      <span className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
        Up next
      </span>
      <TeamMark team={opponent.team} size="sm" />
      <div className="min-w-0">
        <p className="truncate text-sm">
          <span className="font-semibold">
            {`${isHome ? 'vs' : '@'} ${teamFullName(opponent.team)}`}
          </span>{' '}
          <span className="text-muted-foreground">{recordLabel(opponent.record)}</span>
        </p>
        <p className="text-xs text-muted-foreground">
          {`Week ${game.week} · ${gameDateLabel(game.scheduledDate)}`}
        </p>
      </div>
    </div>
  );
}
