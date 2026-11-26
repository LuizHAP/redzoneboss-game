import type { RosterHighlightsProps } from './types';

import { HqBlock } from '@game/components/hq/hqBlock/hqBlock';

const LABEL = 'text-[11px] font-semibold uppercase tracking-wider text-muted-foreground';

export function RosterHighlights({ roster }: RosterHighlightsProps) {
  return (
    <HqBlock title="Team OVR and top players">
      <div className="grid grid-cols-2 gap-4">
        <div>
          <p className={LABEL}>Team OVR</p>
          <p className="font-display text-3xl font-bold text-primary">{roster.averageOverall}</p>
        </div>
        <div>
          <p className={LABEL}>Players</p>
          <p className="font-display text-3xl font-bold">{roster.count}</p>
        </div>
      </div>
      <p className={`${LABEL} mt-4`}>Top players</p>
      <ul className="mt-2 space-y-2">
        {roster.topPlayers.map((player) => (
          <li key={player.id} className="flex items-center gap-3 text-sm">
            <span className="w-11 rounded border border-primary/60 py-0.5 text-center font-display text-xs font-semibold text-primary">
              {player.position}
            </span>
            <span className="w-8 text-xs text-muted-foreground">{`#${player.number}`}</span>
            <span className="min-w-0 flex-1 truncate font-semibold">{`${player.firstName.charAt(0)}. ${player.lastName}`}</span>
            <span className="font-display text-xl font-bold">{player.overall}</span>
          </li>
        ))}
      </ul>
    </HqBlock>
  );
}
