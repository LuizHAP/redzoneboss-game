import type { TeamCalendarProps } from './types';

import { HqLink } from '@game/components/hq/hqLink/hqLink';
import { ResultRow } from '@game/components/hq/recentResults/components/resultRow/resultRow';
import { TeamMark } from '@game/components/team/teamMark/teamMark';
import { Card } from '@game/components/ui/card/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@game/components/ui/tabs/tabs';
import { gameDateLabel } from '@game/lib/career/gameDateLabel';
import { matchupSides } from '@game/lib/career/matchupSides';
import { gamePaths } from '@game/navigation/gamePaths';

const EMPTY = 'p-6 text-center text-sm text-muted-foreground';

const TRIGGER =
  'rounded-none border-b-2 border-transparent py-3 font-display text-sm font-semibold uppercase tracking-wider data-[state=active]:border-primary data-[state=active]:bg-transparent data-[state=active]:shadow-none';

export function TeamCalendar({ upcoming, results, teamId }: TeamCalendarProps) {
  return (
    <Card className="overflow-hidden">
      <Tabs defaultValue="upcoming">
        <TabsList className="grid h-auto w-full grid-cols-2 rounded-none border-b bg-transparent p-0">
          <TabsTrigger value="upcoming" className={TRIGGER}>
            Upcoming
          </TabsTrigger>
          <TabsTrigger value="results" className={TRIGGER}>
            Results
          </TabsTrigger>
        </TabsList>
        <TabsContent value="upcoming" className="mt-0">
          {upcoming.length === 0 && <p className={EMPTY}>No games left on your schedule.</p>}
          <ul>
            {upcoming.map((game) => {
              const { opponent, isHome } = matchupSides(game, teamId);
              return (
                <li
                  key={game.id}
                  className="flex items-center gap-3 border-b px-4 py-2.5 text-sm last:border-b-0"
                >
                  <span className="w-10 text-xs uppercase text-muted-foreground">{`Wk ${game.week}`}</span>
                  <span className="w-4 text-xs text-muted-foreground">{isHome ? 'vs' : '@'}</span>
                  <TeamMark team={opponent.team} size="xs" />
                  <span className="min-w-0 flex-1 truncate font-semibold">
                    {opponent.team.name}
                  </span>
                  <span className="text-xs text-muted-foreground">
                    {gameDateLabel(game.scheduledDate)}
                  </span>
                </li>
              );
            })}
          </ul>
        </TabsContent>
        <TabsContent value="results" className="mt-0">
          {results.length === 0 && <p className={EMPTY}>No games played yet</p>}
          <ul>
            {results.map((game) => (
              <ResultRow key={game.id} game={game} teamId={teamId} />
            ))}
          </ul>
        </TabsContent>
      </Tabs>
      <div className="flex justify-end border-t px-4 py-3">
        <HqLink to={gamePaths.schedule} label="Full schedule" feature="central.team_calendar" />
      </div>
    </Card>
  );
}
