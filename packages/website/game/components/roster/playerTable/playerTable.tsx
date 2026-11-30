import { Star } from 'lucide-react';

import type { PlayerTableProps } from './types';

import { InjuryChip } from '@game/components/roster/injuryChip/injuryChip';
import { OvrChip } from '@game/components/roster/ovrChip/ovrChip';
import { PlayerPhoto } from '@game/components/roster/playerPhoto/playerPhoto';
import { PlayerStatusChip } from '@game/components/roster/playerStatusChip/playerStatusChip';
import { formatHeight, formatSalary } from '@game/lib/roster/formatPlayer';

const TH = 'px-2 py-2.5 font-semibold';
const NUM = 'px-2 py-2.5 text-right tabular-nums';

export function PlayerTable({ groups, injuries, onOpen }: PlayerTableProps) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[860px] border-collapse text-sm">
        <thead>
          <tr className="text-left text-xs uppercase tracking-wider text-muted-foreground">
            <th scope="col" className="w-12 px-4 py-2.5 font-semibold">
              #
            </th>
            <th scope="col" className={TH}>
              Player
            </th>
            <th scope="col" className={TH}>
              OVR
            </th>
            <th scope="col" className={TH}>
              Status
            </th>
            <th scope="col" className={`${TH} text-right`}>
              Age
            </th>
            <th scope="col" className={`${TH} text-right`}>
              Height
            </th>
            <th scope="col" className={`${TH} text-right`}>
              Weight
            </th>
            <th scope="col" className={`${TH} text-right`}>
              Exp
            </th>
            <th scope="col" className={`${TH} text-right`}>
              Salary
            </th>
            <th scope="col" className="px-4 py-2.5 text-right font-semibold">
              Years
            </th>
          </tr>
        </thead>
        {groups.map((group) => (
          <tbody key={group.position} data-tutorial-target="position-group">
            <tr>
              <th
                scope="rowgroup"
                colSpan={10}
                className="border-t px-4 pb-1.5 pt-3.5 text-left font-display text-[13px] font-semibold uppercase tracking-wider text-muted-foreground"
              >
                {`${group.position} · ${group.players.length}`}
              </th>
            </tr>
            {group.players.map((player) => (
              <tr
                key={player.id}
                className="border-t border-border/60"
                data-tutorial-target="player-card"
              >
                <td className="px-4 py-2.5 font-display font-semibold tabular-nums text-muted-foreground">
                  {player.number}
                </td>
                <td className="px-2 py-2.5">
                  <button
                    type="button"
                    onClick={() => onOpen(player)}
                    className="inline-flex min-h-10 items-center gap-3 rounded text-left font-semibold hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    <PlayerPhoto player={player} />
                    {`${player.firstName} ${player.lastName}`}
                    {player.isStarter && (
                      <Star
                        className="h-3.5 w-3.5 fill-amber-500 text-amber-500"
                        aria-label="Starter"
                      />
                    )}
                  </button>
                </td>
                <td className="px-2 py-2.5">
                  <OvrChip rating={player.overallRating} />
                </td>
                <td className="px-2 py-2.5">
                  <span className="flex flex-wrap items-center gap-1.5">
                    <PlayerStatusChip status={player.status} />
                    {injuries[player.id] && <InjuryChip injury={injuries[player.id]!} />}
                  </span>
                </td>
                <td className={NUM}>{player.age}</td>
                <td className={NUM}>{formatHeight(player.height)}</td>
                <td className={NUM}>{`${player.weight} lb`}</td>
                <td className={NUM}>{player.experience}</td>
                <td className={NUM}>{formatSalary(player.salary)}</td>
                <td className="px-4 py-2.5 text-right tabular-nums">{player.contractYears}</td>
              </tr>
            ))}
          </tbody>
        ))}
      </table>
    </div>
  );
}
