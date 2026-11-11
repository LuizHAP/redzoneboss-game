'use client';

import type { RankingCoachProps } from './types';

import { TeamMark } from '@game/components/team/teamMark/teamMark';
import { cn } from '@game/lib/utils';

export function RankingCoach({ row, logoClassName, nameClassName }: RankingCoachProps) {
  return (
    <div className="flex min-w-0 items-center gap-2.5">
      {row.team !== null && <TeamMark team={row.team} size="sm" className={logoClassName} />}
      <div className="min-w-0">
        <div className={cn('truncate font-semibold', nameClassName)}>{row.username}</div>
        {row.team !== null && (
          <div className="truncate text-xs text-muted-foreground">{row.team.name}</div>
        )}
      </div>
    </div>
  );
}
