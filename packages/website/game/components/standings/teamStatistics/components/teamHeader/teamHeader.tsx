import type { TeamHeaderProps } from './types';

import { TeamMark } from '@game/components/team/teamMark/teamMark';
import { Card } from '@game/components/ui/card/card';
import { getOrdinalSuffix } from '@game/lib/gamePlay/getOrdinalSuffix';
import { useLeagueIdentity } from '@game/lib/leagueIdentity/leagueIdentityContext';

export function TeamHeader({ team, season, gamesPlayed }: TeamHeaderProps) {
  const { conferenceNames } = useLeagueIdentity();
  const conference =
    team.conference === 'AFC' || team.conference === 'NFC'
      ? conferenceNames[team.conference]
      : team.conference;
  const rank = season?.divisionRank ?? null;
  const subtitle = [
    `${conference} ${team.division}`,
    `${gamesPlayed} Games Played`,
    rank !== null && `${rank}${getOrdinalSuffix(rank)} in the division`,
  ]
    .filter(Boolean)
    .join(' · ');

  return (
    <Card className="flex flex-wrap items-center gap-4 p-5">
      <TeamMark team={team} size="lg" className="h-16 w-16" />
      <div className="min-w-0 flex-[1_1_260px]">
        <h2 className="font-display text-2xl font-bold uppercase leading-tight sm:text-[32px]">
          {team.city} {team.name}
        </h2>
        <p className="mt-1 text-sm text-muted-foreground">{subtitle}</p>
      </div>
      {season && (
        <dl className="flex gap-6">
          {(
            [
              ['Wins', season.wins],
              ['Losses', season.losses],
              ['Ties', season.ties],
            ] as const
          ).map(([label, value]) => (
            <div key={label} className="flex flex-col-reverse items-center">
              <dt className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                {label}
              </dt>
              <dd className="font-display text-[34px] font-bold leading-none">{value}</dd>
            </div>
          ))}
        </dl>
      )}
    </Card>
  );
}
