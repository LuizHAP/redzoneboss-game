import type { TeamCardProps } from './types';

import { TeamMark } from '@game/components/team/teamMark/teamMark';
import { TEAM_TINT_CLASS, teamTint } from '@game/components/team/teamMark/teamTint';
import { Card } from '@game/components/ui/card/card';
import { recordLabel } from '@game/lib/career/recordLabel';
import { getOrdinalSuffix } from '@game/lib/gamePlay/getOrdinalSuffix';
import { useLeagueIdentity } from '@game/lib/leagueIdentity/leagueIdentityContext';
import { teamCityLine } from '@game/lib/teamNames/teamNames';

const LABEL = 'text-[11px] font-semibold uppercase tracking-wider text-muted-foreground';

export function TeamCard({ team, record, roster }: TeamCardProps) {
  const position = record.divisionPosition;
  const conference = useLeagueIdentity().conferenceNames[team.conference];
  const cityLine = teamCityLine(team);

  return (
    <Card className="overflow-hidden border-t-2 border-t-primary">
      <div
        className={`flex items-center gap-3 border-b p-4 ${TEAM_TINT_CLASS}`}
        style={{ backgroundImage: teamTint(team.primaryColor) }}
      >
        <TeamMark team={team} size="md" />
        <div className="min-w-0">
          {cityLine !== null && (
            <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
              {cityLine}
            </p>
          )}
          <p className="truncate font-display text-3xl font-bold uppercase leading-none">
            {team.name}
          </p>
          <p className="mt-1 text-xs text-muted-foreground">{`${conference} · ${team.division} Division`}</p>
        </div>
      </div>
      <div
        className={`grid divide-x border-b ${position === null ? 'grid-cols-2' : 'grid-cols-3'}`}
      >
        <div className="p-4">
          <p className={LABEL}>Record</p>
          <p className="font-display text-3xl font-bold">{recordLabel(record)}</p>
        </div>
        {position !== null && (
          <div className="p-4">
            <p className={LABEL}>Division</p>
            <p className="font-display text-xl font-bold text-primary">{`${position}${getOrdinalSuffix(position)}`}</p>
            <p className="text-xs text-muted-foreground">{`in ${conference} ${team.division}`}</p>
          </div>
        )}
        <div className="p-4">
          <p className={LABEL}>Team OVR</p>
          <p className="font-display text-3xl font-bold text-primary">{roster.averageOverall}</p>
          <p className="text-xs text-muted-foreground">{`${roster.count} players`}</p>
        </div>
      </div>
      {team.stadium && (
        <div className="flex items-start justify-between gap-3 p-4">
          <div className="min-w-0">
            <p className={LABEL}>Stadium</p>
            <p className="truncate text-sm font-semibold">{team.stadium.name}</p>
          </div>
          <p className="text-xs text-muted-foreground">{`${team.stadium.capacity.toLocaleString('en-US')} seats`}</p>
        </div>
      )}
    </Card>
  );
}
