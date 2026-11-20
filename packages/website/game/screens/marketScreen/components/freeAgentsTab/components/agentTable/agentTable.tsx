import type { AgentTableProps } from './types';

import { NeedBadge } from '@game/components/roster/needBadge/needBadge';
import { OvrChip } from '@game/components/roster/ovrChip/ovrChip';
import { Button } from '@game/components/ui/button/button';
import { formatMoney, formatYears } from '@game/lib/market/formatMoney';

const HEAD = 'px-2 py-2.5 font-semibold';

export function AgentTable({ agents, needs, canOffer, onOffer }: AgentTableProps) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[720px] border-collapse text-sm">
        <thead>
          <tr className="text-left text-xs uppercase tracking-wider text-muted-foreground">
            <th scope="col" className={`${HEAD} px-4`}>
              Player
            </th>
            <th scope="col" className={HEAD}>
              Pos
            </th>
            <th scope="col" className={HEAD}>
              OVR
            </th>
            <th scope="col" className={`${HEAD} text-right`}>
              Age
            </th>
            <th scope="col" className={`${HEAD} text-right`}>
              Asking
            </th>
            <th scope="col" className={`${HEAD} text-right`}>
              Years
            </th>
            <th scope="col" className={`${HEAD} px-4 text-right`}>
              <span className="sr-only">Action</span>
            </th>
          </tr>
        </thead>
        <tbody>
          {agents.map((agent) => (
            <tr key={agent.playerId} className="border-t">
              <td className="px-4 py-2.5">
                <span className="font-semibold">{agent.name}</span>{' '}
                {needs.has(agent.position) && <NeedBadge need={needs.get(agent.position)!} />}
              </td>
              <td className="px-2 py-2.5 font-semibold text-muted-foreground">{agent.position}</td>
              <td className="px-2 py-2.5">
                <OvrChip rating={agent.overall} />
              </td>
              <td className="px-2 py-2.5 text-right tabular-nums">{agent.age}</td>
              <td className="px-2 py-2.5 text-right tabular-nums">
                {formatMoney(agent.askSalary)}
              </td>
              <td className="px-2 py-2.5 text-right tabular-nums">{formatYears(agent.askYears)}</td>
              <td className="px-4 py-1.5 text-right">
                <Button
                  size="sm"
                  disabled={!canOffer}
                  onClick={() => onOffer(agent)}
                  aria-label={`Make offer to ${agent.name}`}
                  className="font-bold"
                >
                  Make offer
                </Button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
