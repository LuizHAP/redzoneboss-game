import { AdvanceAction } from './components/advanceAction/advanceAction';
import { ByeView } from './components/byeView/byeView';
import { GameDayView } from './components/gameDayView/gameDayView';
import { NoGamesView } from './components/noGamesView/noGamesView';
import { PlayoffChoicesAction } from './components/playoffChoicesAction/playoffChoicesAction';
import { SeasonCompleteView } from './components/seasonCompleteView/seasonCompleteView';
import { UpNext } from './components/upNext/upNext';
import { WeekCardHeader } from './components/weekCardHeader/weekCardHeader';
import { weekCardHeaderFor } from './components/weekCardHeader/weekCardHeaderFor';
import { WeekPlayedView } from './components/weekPlayedView/weekPlayedView';
import type { WeekGameCardProps } from './types';

import { LeagueWeekCard } from '@game/components/leagues/leagueWeekCard/leagueWeekCard';
import { Card } from '@game/components/ui/card/card';
import { divisionPositionLabel } from '@game/lib/career/divisionPositionLabel';
import { playoffStakes } from '@game/lib/career/playoffStakes';
import { useLeagueIdentity } from '@game/lib/leagueIdentity/leagueIdentityContext';

export function WeekGameCard({
  weekCard,
  team,
  season,
  record,
  lastResult,
  seasonResult,
  onOpenGame,
  playoff,
  draftOpen = false,
  renewalsLeaving = [],
  seasonCard,
  league = null,
  ...advance
}: WeekGameCardProps) {
  const { state, game, nextGame, strength, offWeek } = weekCard;
  const { conferenceNames } = useLeagueIdentity();

  return (
    <Card data-testid="week-game-card" data-state={state} className="overflow-hidden">
      <WeekCardHeader {...weekCardHeaderFor(weekCard, season, seasonResult)} />
      <div className="space-y-5 p-4 sm:p-6 lg:space-y-3 lg:p-4">
        {(state === 'gameDay' || state === 'inProgress') && game && (
          <GameDayView
            game={game}
            strength={strength}
            divisionLabel={
              game.playoffRound !== null
                ? playoffStakes(game.playoffRound)
                : divisionPositionLabel(
                    record.divisionPosition,
                    conferenceNames[team.conference],
                    team.division
                  )
            }
            actionLabel={draftOpen ? 'Draft first' : state === 'inProgress' ? 'Resume' : 'Play'}
            onOpenGame={onOpenGame}
          />
        )}
        {state === 'weekDone' && (
          <>
            {game ? (
              <WeekPlayedView game={game} teamId={team.id} record={record} />
            ) : (
              <ByeView
                team={team}
                season={season}
                record={record}
                reason={offWeek ?? 'bye'}
                lastResult={lastResult}
              />
            )}
            {nextGame && <UpNext game={nextGame} teamId={team.id} />}
            {league === null && weekCard.playoffChoices && playoff && (
              <PlayoffChoicesAction
                choices={weekCard.playoffChoices}
                isAdvancing={advance.isAdvancing}
                {...playoff}
              />
            )}
            {league === null && weekCard.advance && (
              <AdvanceAction
                label={weekCard.advance.label}
                {...advance}
                disabled={playoff?.isSimulating ?? false}
              />
            )}
          </>
        )}
        {state === 'seasonComplete' && seasonResult && (
          <SeasonCompleteView
            result={seasonResult}
            team={team}
            record={record}
            leaving={renewalsLeaving}
            seasonCard={seasonCard}
          />
        )}
        {(state === 'noGames' || (state === 'seasonComplete' && !seasonResult)) && (
          <NoGamesView team={team} season={season} record={record} />
        )}
        {league !== null && <LeagueWeekCard week={league} />}
      </div>
    </Card>
  );
}
