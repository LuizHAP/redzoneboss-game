import { winPercentage } from '@endzone/league/domains/standings/winPercentage';

import type { DivisionBlockProps } from './types';

import { HqBlock } from '@game/components/hq/hqBlock/hqBlock';
import { HumanChip } from '@game/components/standings/humanChip/humanChip';
import { YouChip } from '@game/components/standings/youChip/youChip';
import { TeamMark } from '@game/components/team/teamMark/teamMark';
import { useHumanClubs } from '@game/hooks/useHumanClubs/useHumanClubs';
import { pctLabel } from '@game/lib/career/pctLabel';
import { recordLabel } from '@game/lib/career/recordLabel';
import { differentialClass, differentialLabel } from '@game/lib/standings/pointDifferential';
import { cn } from '@game/lib/utils';

const HEAD = 'py-2 text-xs font-semibold uppercase tracking-wider';

export function DivisionBlock({ title, teams, teamId, onTeamClick }: DivisionBlockProps) {
  const humans = useHumanClubs();
  return (
    <HqBlock title={title} bodyClassName="p-0">
      <table className="w-full text-sm">
        <thead>
          <tr className="text-muted-foreground">
            <th scope="col" className={`${HEAD} pl-4 text-left`}>
              Team
            </th>
            <th scope="col" className={`${HEAD} w-20 px-2 text-right`}>
              W-L-T
            </th>
            <th scope="col" className={`${HEAD} w-16 px-2 text-right`}>
              PCT
            </th>
            <th scope="col" className={`${HEAD} w-16 pr-4 text-right`}>
              +/-
            </th>
          </tr>
        </thead>
        <tbody>
          {teams.map((team, index) => {
            const isOwn = team.teamId === teamId;
            const differential = team.pointsFor - team.pointsAgainst;
            return (
              <tr
                key={team.teamId}
                aria-current={isOwn ? 'true' : undefined}
                className={cn('border-t', isOwn && 'bg-primary/10')}
              >
                <td className="py-2 pl-4">
                  <button
                    type="button"
                    onClick={() => onTeamClick?.(team.teamId)}
                    className="flex min-h-7 items-center gap-2.5 rounded text-left hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    <span className="w-3.5 font-display font-semibold text-muted-foreground">
                      {index + 1}
                    </span>
                    <TeamMark
                      team={{
                        city: team.teamCity,
                        name: team.teamName,
                        abbreviation: team.abbreviation,
                        primaryColor: team.primaryColor,
                        secondaryColor: team.secondaryColor,
                        logoUrl: team.logoUrl,
                      }}
                      size="xs"
                      className="h-6 w-6"
                    />
                    <span className="font-display font-semibold uppercase">{team.teamName}</span>
                    {isOwn && <YouChip />}
                    {humans[team.teamId] !== undefined && (
                      <HumanChip username={humans[team.teamId]!} />
                    )}
                  </button>
                </td>
                <td className="px-2 py-2 text-right tabular-nums">{recordLabel(team)}</td>
                <td className="px-2 py-2 text-right tabular-nums text-muted-foreground">
                  {pctLabel(winPercentage(team.wins, team.losses, team.ties))}
                </td>
                <td
                  className={cn(
                    'py-2 pr-4 text-right font-semibold tabular-nums',
                    differentialClass(differential)
                  )}
                >
                  {differentialLabel(differential)}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </HqBlock>
  );
}
