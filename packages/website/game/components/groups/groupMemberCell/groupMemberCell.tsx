import type { GroupMemberCellProps } from './types';
import { OwnerPill } from '../ownerPill/ownerPill';

import { TeamMark } from '@game/components/team/teamMark/teamMark';
import { cn } from '@game/lib/utils';

export function GroupMemberCell({ row, wrap = false }: GroupMemberCellProps) {
  return (
    <div className="flex min-w-0 items-center gap-2.5">
      {row.team === null ? (
        <span className="h-6 w-6 shrink-0" />
      ) : (
        <TeamMark team={row.team} size="sm" className="h-6 w-6" />
      )}
      <div className="min-w-0">
        <div className={cn('font-semibold', wrap ? 'break-all' : 'truncate')}>
          {row.username}
          {row.isOwner && <OwnerPill small />}
        </div>
        <div className={cn('text-xs text-muted-foreground', wrap ? 'break-words' : 'truncate')}>
          {row.team === null ? 'Sem carreira ainda' : row.team.name}
        </div>
      </div>
    </div>
  );
}
