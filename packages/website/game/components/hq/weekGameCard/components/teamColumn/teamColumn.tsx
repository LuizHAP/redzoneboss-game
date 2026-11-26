import type { TeamColumnProps } from './types';

import { TeamMark } from '@game/components/team/teamMark/teamMark';
import { recordLabel } from '@game/lib/career/recordLabel';
import { teamCityLine } from '@game/lib/teamNames/teamNames';

export function TeamColumn({ side, label }: TeamColumnProps) {
  const cityLine = teamCityLine(side.team);

  return (
    <div className="flex min-w-0 flex-col items-center gap-0.5 text-center">
      <TeamMark team={side.team} size="lg" className="mb-2 lg:mb-1 lg:h-11 lg:w-11" />
      <span className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
        {side.seed === null ? label : `${label} · #${side.seed} seed`}
      </span>
      {cityLine !== null && <span className="text-xs text-muted-foreground">{cityLine}</span>}
      <span className="max-w-full truncate font-display text-lg font-bold uppercase leading-tight sm:text-3xl">
        {side.team.name}
      </span>
      <span className="text-xs text-muted-foreground">{recordLabel(side.record)}</span>
    </div>
  );
}
