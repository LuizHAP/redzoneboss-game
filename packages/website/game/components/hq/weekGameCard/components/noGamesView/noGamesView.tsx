import type { HubSeason } from '@endzone/shared/types/hub';

import type { NoGamesViewProps } from './types';

import { HqLink } from '@game/components/hq/hqLink/hqLink';
import { seasonFinishLine } from '@game/lib/career/seasonFinishLine';
import { useLeagueIdentity } from '@game/lib/leagueIdentity/leagueIdentityContext';
import { gamePaths } from '@game/navigation/gamePaths';

const TITLES: Partial<Record<HubSeason['status'], string>> = {
  upcoming: 'Season not started',
  preseason: 'Season not started',
  regular: 'Regular season complete',
  playoffs: 'Season over',
  completed: 'Season complete',
};

export function NoGamesView({ team, season, record }: NoGamesViewProps) {
  const conference = useLeagueIdentity().conferenceNames[team.conference];

  return (
    <div className="space-y-3 py-2 text-center">
      <p className="font-display text-4xl font-bold uppercase">
        {TITLES[season.status] ?? 'No games left this season'}
      </p>
      <p className="mx-auto max-w-md text-sm text-muted-foreground">
        {seasonFinishLine(team, record, conference)}
      </p>
      <HqLink to={gamePaths.schedule} label="View schedule" feature="central.no_games" />
    </div>
  );
}
