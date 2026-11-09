'use client';

import type { NewsLogosProps } from './types';

import { TeamMark } from '@game/components/team/teamMark/teamMark';
import { cn } from '@game/lib/utils';

export function NewsLogos({ teams, className }: NewsLogosProps) {
  return (
    <div className="flex min-w-9 items-center pt-0.5">
      {teams.map((team) => (
        <TeamMark
          key={team.id}
          team={team}
          size="sm"
          className={cn('-mr-1.5 h-7 w-7 text-[10px]', className)}
        />
      ))}
    </div>
  );
}
