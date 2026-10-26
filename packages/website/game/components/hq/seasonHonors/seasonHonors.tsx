import type { HubTeamSummary } from '@endzone/shared/types/hub';

import type { SeasonHonorsProps } from './types';

import { HqBlock } from '@game/components/hq/hqBlock/hqBlock';
import { TeamMark } from '@game/components/team/teamMark/teamMark';
import { useLeagueIdentity } from '@game/lib/leagueIdentity/leagueIdentityContext';
import { cn } from '@game/lib/utils';
import { gamePaths } from '@game/navigation/gamePaths';

function HonorRow({ team, note, isOwn }: { team: HubTeamSummary; note: string; isOwn: boolean }) {
  return (
    <li className={cn('flex items-center gap-2 px-4 py-1.5 text-sm', isOwn && 'bg-primary/10')}>
      <TeamMark team={team} size="xs" className="h-5 w-5" />
      <span className="min-w-0 flex-1 truncate font-display font-semibold uppercase">
        {team.name}
      </span>
      <span className="text-xs text-muted-foreground">{note}</span>
    </li>
  );
}

export function SeasonHonors({ result, teamId }: SeasonHonorsProps) {
  const { conferenceNames } = useLeagueIdentity();
  const section =
    'px-4 pb-1 pt-3 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground';

  return (
    <HqBlock
      title={`${result.year} honors`}
      link={{ to: gamePaths.schedule, label: 'Bracket', feature: 'central.bracket' }}
      bodyClassName="p-0 pb-2"
    >
      <p className={section}>Champion</p>
      <ul>
        <HonorRow team={result.champion} note="Super Bowl" isOwn={result.champion.id === teamId} />
      </ul>
      <p className={section}>Conference champions</p>
      <ul>
        {result.conferenceChampions.map((team, i) => (
          <HonorRow
            key={team.id}
            team={team}
            note={conferenceNames[i === 0 ? 'AFC' : 'NFC']}
            isOwn={team.id === teamId}
          />
        ))}
      </ul>
      <p className={section}>Division winners</p>
      <ul>
        {result.divisionWinners.map(({ team, conference, division }) => (
          <HonorRow
            key={team.id}
            team={team}
            note={`${conferenceNames[conference]} ${division}`}
            isOwn={team.id === teamId}
          />
        ))}
      </ul>
    </HqBlock>
  );
}
