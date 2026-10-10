import type { DivisionTableProps } from './types';

import { HqBlock } from '@game/components/hq/hqBlock/hqBlock';
import { TeamMark } from '@game/components/team/teamMark/teamMark';
import { recordLabel } from '@game/lib/career/recordLabel';
import { cn } from '@game/lib/utils';
import { gamePaths } from '@game/navigation/gamePaths';

function pctLabel(winPercentage: number): string {
  return winPercentage.toFixed(3).replace(/^0/, '');
}

function differentialLabel(differential: number): string {
  return differential > 0 ? `+${differential}` : String(differential);
}

function differentialClass(differential: number): string {
  if (differential > 0) return 'text-green-600 dark:text-green-400';
  if (differential < 0) return 'text-red-600 dark:text-red-400';
  return 'text-muted-foreground';
}

const HEAD = 'py-2 text-[11px] font-semibold uppercase tracking-wider';

export function DivisionTable({ divisionName, rows, teamId }: DivisionTableProps) {
  return (
    <HqBlock
      title={divisionName}
      link={{ to: gamePaths.standings, label: 'Standings' }}
      bodyClassName="p-0"
    >
      <table className="w-full text-sm">
        <thead>
          <tr className="border-b text-muted-foreground">
            <th colSpan={2} className={`${HEAD} pl-4 text-left`}>
              Team
            </th>
            <th className={`${HEAD} text-right`}>W-L-T</th>
            <th className={`${HEAD} text-right`}>PCT</th>
            <th className={`${HEAD} pr-4 text-right`}>Diff</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row, index) => {
            const isOwn = row.team.id === teamId;
            return (
              <tr
                key={row.team.id}
                aria-current={isOwn ? 'true' : undefined}
                className={cn('border-b last:border-b-0', isOwn && 'bg-primary/10')}
              >
                <td className="w-8 py-2.5 pl-4 text-xs text-muted-foreground">{index + 1}</td>
                <td className="py-2.5">
                  <span className="flex items-center gap-2">
                    <TeamMark team={row.team} size="xs" className="h-5 w-5" />
                    <span className="font-display font-semibold uppercase">{row.team.name}</span>
                    {isOwn && (
                      <span className="rounded bg-primary px-1 text-[10px] font-bold uppercase text-primary-foreground">
                        You
                      </span>
                    )}
                  </span>
                </td>
                <td className="py-2.5 text-right font-semibold tabular-nums">{recordLabel(row)}</td>
                <td className="py-2.5 text-right tabular-nums text-muted-foreground">
                  {pctLabel(row.winPercentage)}
                </td>
                <td
                  className={cn(
                    'py-2.5 pr-4 text-right font-semibold tabular-nums',
                    differentialClass(row.pointDifferential)
                  )}
                >
                  {differentialLabel(row.pointDifferential)}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </HqBlock>
  );
}
