import type { HubGame } from '@endzone/shared/types/hub';

import { LeagueGameRow } from './components/leagueGameRow/leagueGameRow';
import type { AroundTheLeagueProps } from './types';

import { HqBlock } from '@game/components/hq/hqBlock/hqBlock';

function weekSummary(week: number, games: HubGame[]): string {
  if (games.length === 0) return '—';
  const live = games.filter((game) => game.status === 'in_progress').length;
  const final = games.filter((game) => game.status === 'completed').length;
  return [`Week ${week}`, live > 0 && `${live} live`, final > 0 && `${final} final`]
    .filter(Boolean)
    .join(' · ');
}

export function AroundTheLeague({ games, week, teamId }: AroundTheLeagueProps) {
  return (
    <HqBlock title="Around the league" meta={weekSummary(week, games)} bodyClassName="p-0">
      {games.length === 0 ? (
        <p className="p-6 text-center text-sm text-muted-foreground">No games this week.</p>
      ) : (
        <ul className="grid sm:grid-cols-2 sm:[&>li:nth-child(odd)]:border-r">
          {games.map((game) => (
            <LeagueGameRow
              key={game.id}
              game={game}
              isOwnGame={game.home.team.id === teamId || game.away.team.id === teamId}
            />
          ))}
        </ul>
      )}
    </HqBlock>
  );
}
