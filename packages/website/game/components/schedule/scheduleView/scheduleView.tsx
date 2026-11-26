import { ROUND_NAMES } from '@endzone/shared/constants/roundNames';
import { roundOfWeek } from '@endzone/shared/utils/playoffWeeks';
import { Calendar, Loader2 } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useOptimistic, useTransition } from 'react';

import { ScheduleEmpty } from './components/scheduleEmpty/scheduleEmpty';
import type { ScheduleViewProps } from './types';

import { HqBlock } from '@game/components/hq/hqBlock/hqBlock';
import { TeamCalendar } from '@game/components/hq/teamCalendar/teamCalendar';
import { GameCard } from '@game/components/schedule/gameCard/gameCard';
import { WeekSelector } from '@game/components/schedule/weekSelector/weekSelector';
import { YourGame } from '@game/components/schedule/yourGame/yourGame';
import { defaultScheduleWeek } from '@game/lib/schedule/defaultScheduleWeek';
import { gamePaths } from '@game/navigation/gamePaths';
import type { ScheduleGame } from '@game/server/data/schedule/types';

function otherGamesSummary(games: ScheduleGame[]): string {
  const live = games.filter((game) => game.status === 'in_progress').length;
  const final = games.filter((game) => game.status === 'completed').length;
  const counts = [live > 0 && `${live} live`, final > 0 && `${final} final`].filter(Boolean);
  return [
    counts.length > 0 ? counts.join(' · ') : `${games.length} games`,
    'Other games progress while you play',
  ].join(' · ');
}

export function ScheduleView({
  season,
  selectedWeek,
  games,
  teamId,
  calendar = null,
}: ScheduleViewProps) {
  const router = useRouter();
  const [isChangingWeek, startWeekChange] = useTransition();
  const [shownWeek, showWeek] = useOptimistic(selectedWeek);

  if (!season || season.status === 'upcoming') {
    return <ScheduleEmpty hasSeason={season !== null} />;
  }

  const handleWeekChange = (week: number) => {
    startWeekChange(() => {
      showWeek(week);
      router.push(`${gamePaths.schedule}?week=${week}`, { scroll: false });
    });
  };

  const isOwn = (game: ScheduleGame) => game.homeTeamId === teamId || game.awayTeamId === teamId;
  const userGames = teamId !== undefined ? games.filter(isOwn) : [];
  const otherGames = games.filter((game) => teamId === undefined || !isOwn(game));
  const round = roundOfWeek(season.totalWeeks, selectedWeek);
  const weekLabel = round === null ? `Week ${selectedWeek}` : ROUND_NAMES[round];

  return (
    <div className="flex flex-col gap-4" data-testid="schedule-view">
      <WeekSelector
        currentWeek={defaultScheduleWeek(season)}
        totalWeeks={season.status === 'regular' ? season.totalWeeks : season.totalWeeks + 4}
        regularWeeks={season.totalWeeks}
        selectedWeek={shownWeek}
        onWeekChange={handleWeekChange}
      />

      <div
        className={
          calendar !== null && teamId !== undefined
            ? 'grid gap-4 lg:grid-cols-[2.2fr_1fr] lg:items-start'
            : undefined
        }
      >
        <div className="flex min-w-0 flex-col gap-4">
          {isChangingWeek ? (
            <div className="flex justify-center py-10">
              <Loader2 className="h-8 w-8 animate-spin text-primary" />
            </div>
          ) : games.length === 0 ? (
            <HqBlock title={weekLabel}>
              <div className="flex flex-col items-center gap-1.5 py-8 text-center">
                <Calendar className="mb-2 h-10 w-10 text-muted-foreground" aria-hidden="true" />
                <p className="font-display text-lg font-semibold uppercase">No Games Scheduled</p>
                <p className="text-sm text-muted-foreground">
                  There are no games scheduled for this week.
                </p>
              </div>
            </HqBlock>
          ) : (
            <>
              {teamId !== undefined &&
                userGames.map((game) => (
                  <YourGame key={game.id} game={game} teamId={teamId} weekLabel={weekLabel} />
                ))}
              {otherGames.length > 0 && (
                <HqBlock
                  title={userGames.length > 0 ? 'Other games' : 'Games'}
                  meta={otherGamesSummary(otherGames)}
                  bodyClassName="p-0"
                >
                  <ul className="grid grid-cols-[repeat(auto-fill,minmax(min(300px,100%),1fr))]">
                    {otherGames.map((game) => (
                      <GameCard key={game.id} game={game} />
                    ))}
                  </ul>
                </HqBlock>
              )}
            </>
          )}
        </div>
        {calendar !== null && teamId !== undefined && (
          <TeamCalendar upcoming={calendar.upcoming} results={calendar.results} teamId={teamId} />
        )}
      </div>
    </div>
  );
}
