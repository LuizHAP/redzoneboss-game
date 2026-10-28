import { winPercentage } from '@endzone/league/domains/standings/winPercentage';

import type { RankingRowProps } from './types';

import { YouChip } from '@game/components/standings/youChip/youChip';
import { TeamMark } from '@game/components/team/teamMark/teamMark';
import { pctLabel } from '@game/lib/career/pctLabel';
import { recordLabel } from '@game/lib/career/recordLabel';
import { differentialClass, differentialLabel } from '@game/lib/standings/pointDifferential';
import { cn } from '@game/lib/utils';

const NUM = 'px-2 py-2 text-right tabular-nums';
const BANDS = { top: 'bg-green-500/5', bottom: 'bg-red-500/5' } as const;

export function RankingRow({ team, band, isOwn, onTeamClick }: RankingRowProps) {
  return (
    <tr
      aria-current={isOwn ? 'true' : undefined}
      className={cn('border-t', isOwn ? 'bg-primary/10' : band !== null && BANDS[band])}
    >
      <td className="px-4 py-2 font-display font-bold text-muted-foreground">{team.rank}</td>
      <td className="px-2 py-2">
        <button
          type="button"
          onClick={() => onTeamClick?.(team.teamId)}
          className="flex min-h-7 items-center gap-2.5 rounded text-left hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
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
          <span className="font-semibold">
            {team.teamCity} {team.teamName}
          </span>
          {isOwn && <YouChip />}
        </button>
      </td>
      <td className={NUM}>{recordLabel(team)}</td>
      <td className={cn(NUM, 'text-muted-foreground')}>
        {pctLabel(winPercentage(team.wins, team.losses, team.ties))}
      </td>
      <td className={NUM}>{team.pointsFor}</td>
      <td className={NUM}>{team.pointsAgainst}</td>
      <td
        className={cn(
          'px-4 py-2 text-right font-semibold tabular-nums',
          differentialClass(team.pointDifferential)
        )}
      >
        {differentialLabel(team.pointDifferential)}
      </td>
    </tr>
  );
}
