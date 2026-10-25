import type { HubSeason } from '@endzone/shared/types/hub';

import type { NoGamesViewProps } from './types';

import { HqLink } from '@game/components/hq/hqLink/hqLink';
import { recordLabel } from '@game/lib/career/recordLabel';
import { getOrdinalSuffix } from '@game/lib/gamePlay/getOrdinalSuffix';
import { useLeagueIdentity } from '@game/lib/leagueIdentity/leagueIdentityContext';
import { gamePaths } from '@game/navigation/gamePaths';

const TITLES: Partial<Record<HubSeason['status'], string>> = {
  regular: 'Regular season complete',
  playoffs: 'Season over',
  completed: 'Season complete',
};

export function NoGamesView({ team, season, record }: NoGamesViewProps) {
  const position = record.divisionPosition;
  const conference = useLeagueIdentity().conferenceNames[team.conference];
  const standing =
    position === null
      ? ''
      : `, ${position}${getOrdinalSuffix(position)} in the ${conference} ${team.division}`;
  const bracket =
    season.status === 'regular' ? " The playoff bracket hasn't been generated yet." : '';

  return (
    <div className="space-y-3 py-2 text-center">
      <p className="font-display text-4xl font-bold uppercase">
        {TITLES[season.status] ?? 'No games left this season'}
      </p>
      <p className="mx-auto max-w-md text-sm text-muted-foreground">
        {`${team.city} finished ${recordLabel(record)}${standing}.${bracket}`}
      </p>
      <HqLink to={gamePaths.schedule} label="View schedule" feature="central.no_games" />
    </div>
  );
}
