import type { PlayerGridProps } from './types';

import { InjuryChip } from '@game/components/roster/injuryChip/injuryChip';
import { OvrChip } from '@game/components/roster/ovrChip/ovrChip';
import { PlayerStatusChip } from '@game/components/roster/playerStatusChip/playerStatusChip';
import { formatHeight, formatSalary } from '@game/lib/roster/formatPlayer';

export function PlayerGrid({ groups, injuries, onOpen }: PlayerGridProps) {
  return (
    <div className="flex flex-col gap-5 p-4">
      {groups.map((group) => (
        <div
          key={group.position}
          className="flex flex-col gap-2.5"
          data-tutorial-target="position-group"
        >
          <h3 className="font-display text-[13px] font-semibold uppercase tracking-wider text-muted-foreground">
            {`${group.position} · ${group.players.length}`}
          </h3>
          <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {group.players.map((player) => (
              <li key={player.id} data-tutorial-target="player-card">
                <button
                  type="button"
                  onClick={() => onOpen(player)}
                  className="flex w-full flex-col gap-2.5 rounded-lg border px-3.5 py-3 text-left transition-colors hover:bg-muted/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  <span className="flex items-center gap-2.5">
                    <span className="min-w-8 font-display text-[22px] font-bold text-muted-foreground">
                      {player.number}
                    </span>
                    <span className="min-w-0 flex-1 truncate font-semibold">
                      {`${player.firstName} ${player.lastName}`}
                    </span>
                    <OvrChip rating={player.overallRating} />
                  </span>
                  <span className="flex flex-wrap items-center gap-x-3 gap-y-1.5 text-xs text-muted-foreground">
                    <PlayerStatusChip status={player.status} />
                    {injuries[player.id] && <InjuryChip injury={injuries[player.id]!} />}
                    <span>{`Age ${player.age}`}</span>
                    <span>{`${formatHeight(player.height)} · ${player.weight} lb`}</span>
                    <span>{`${formatSalary(player.salary)} · ${player.contractYears} yrs`}</span>
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </div>
      ))}
    </div>
  );
}
