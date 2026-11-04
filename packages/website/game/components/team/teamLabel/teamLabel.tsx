import type { TeamLabelProps } from './types';

import { TeamMark } from '@game/components/team/teamMark/teamMark';
import { cn } from '@game/lib/utils';

export function TeamLabel({ team, size = 'xs', className, textClassName }: TeamLabelProps) {
  return (
    <span className={cn('inline-flex min-w-0 items-center gap-1.5', className)}>
      <TeamMark team={team} size={size} />
      <span className={cn('truncate', textClassName)}>{team.abbreviation}</span>
    </span>
  );
}
