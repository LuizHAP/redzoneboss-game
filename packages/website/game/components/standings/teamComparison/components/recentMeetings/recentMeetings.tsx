import type { RecentMeetingsProps } from './types';

import { TeamLabel } from '@game/components/team/teamLabel/teamLabel';
import { gameDateLabel } from '@game/lib/career/gameDateLabel';
import { cn } from '@game/lib/utils';

export function RecentMeetings({ team1, team2, games }: RecentMeetingsProps) {
  return (
    <div className="flex flex-col gap-1.5 border-t px-4 py-3">
      <h4 className="text-[13px] font-semibold uppercase tracking-wider">Recent meetings</h4>
      <ul className="flex flex-col gap-1 text-sm">
        {games.slice(0, 5).map((game) => {
          const team1Home = game.homeTeamId === team1.id;
          const score1 = team1Home ? game.homeScore : game.awayScore;
          const score2 = team1Home ? game.awayScore : game.homeScore;
          const done = game.status === 'completed';
          return (
            <li key={game.id} className="flex flex-wrap items-center gap-x-3">
              <span className="w-24 text-xs text-muted-foreground">
                {gameDateLabel(game.scheduledDate)}
              </span>
              <span className="font-display font-semibold tabular-nums">
                <span className={cn(done && score1 < score2 && 'text-muted-foreground')}>
                  <TeamLabel team={team1} /> {score1}
                </span>
                <span className="text-muted-foreground"> – </span>
                <span className={cn(done && score2 < score1 && 'text-muted-foreground')}>
                  {score2} <TeamLabel team={team2} />
                </span>
              </span>
              <span className="text-xs text-muted-foreground">
                @ <TeamLabel team={team1Home ? team1 : team2} />
              </span>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
