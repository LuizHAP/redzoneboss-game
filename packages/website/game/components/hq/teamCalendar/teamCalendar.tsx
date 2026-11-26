import type { TeamCalendarProps } from './types';

import { ResultRow } from '@game/components/hq/recentResults/components/resultRow/resultRow';
import { TeamMark } from '@game/components/team/teamMark/teamMark';
import { Card } from '@game/components/ui/card/card';
import { Tabs, TabsContent } from '@game/components/ui/tabs/tabs';
import {
  UnderlineTabsList,
  UnderlineTabsTrigger,
} from '@game/components/ui/underlineTabs/underlineTabs';
import { kickoffDateTime } from '@game/lib/career/kickoffLabel';
import { matchupSides } from '@game/lib/career/matchupSides';

const EMPTY = 'p-6 text-center text-sm text-muted-foreground';

export function TeamCalendar({ upcoming, results, teamId }: TeamCalendarProps) {
  return (
    <Card className="overflow-hidden" role="region" aria-label="Your season">
      <Tabs defaultValue="upcoming">
        <UnderlineTabsList className="grid grid-cols-2 gap-0">
          <UnderlineTabsTrigger value="upcoming">Upcoming</UnderlineTabsTrigger>
          <UnderlineTabsTrigger value="results">Results</UnderlineTabsTrigger>
        </UnderlineTabsList>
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
                    {kickoffDateTime(game.kickoff)}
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
    </Card>
  );
}
