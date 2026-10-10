import { AdvanceAction } from './components/advanceAction/advanceAction';
import { ByeView } from './components/byeView/byeView';
import { GameDayView } from './components/gameDayView/gameDayView';
import { NoGamesView } from './components/noGamesView/noGamesView';
import { UpNext } from './components/upNext/upNext';
import { WeekCardHeader } from './components/weekCardHeader/weekCardHeader';
import { weekCardHeaderFor } from './components/weekCardHeader/weekCardHeaderFor';
import { WeekPlayedView } from './components/weekPlayedView/weekPlayedView';
import type { WeekGameCardProps } from './types';

import { Card } from '@game/components/ui/card/card';
import { divisionPositionLabel } from '@game/lib/career/divisionPositionLabel';

export function WeekGameCard({
  weekCard,
  team,
  season,
  record,
  onOpenGame,
  ...advance
}: WeekGameCardProps) {
  const { state, game, nextGame, strength } = weekCard;

  return (
    <Card data-testid="week-game-card" data-state={state} className="overflow-hidden">
      <WeekCardHeader {...weekCardHeaderFor(weekCard, season)} />
      <div className="space-y-5 p-4 sm:p-6">
        {(state === 'gameDay' || state === 'inProgress') && game && (
          <GameDayView
            game={game}
            strength={strength}
            divisionLabel={divisionPositionLabel(
              record.divisionPosition,
              team.conference,
              team.division
            )}
            actionLabel={state === 'inProgress' ? 'Resume' : 'Play'}
            onOpenGame={onOpenGame}
          />
        )}
        {state === 'weekDone' && (
          <>
            {game ? (
              <WeekPlayedView game={game} teamId={team.id} record={record} />
            ) : (
              <ByeView team={team} week={season.currentWeek} />
            )}
            {nextGame && <UpNext game={nextGame} teamId={team.id} />}
            <AdvanceAction nextWeek={season.currentWeek + 1} {...advance} />
          </>
        )}
        {state === 'noGames' && <NoGamesView team={team} season={season} record={record} />}
      </div>
    </Card>
  );
}
