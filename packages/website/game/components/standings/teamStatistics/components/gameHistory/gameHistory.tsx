import type { GameHistoryProps } from './types';
import { teamGameOutcome, teamGameResult, teamGameScore } from '../../teamGameResult';
import type { TeamGame } from '../../types';
import { GamePlaysDialog } from '../gamePlaysDialog/gamePlaysDialog';

import { HqBlock } from '@game/components/hq/hqBlock/hqBlock';
import { OutcomeChip } from '@game/components/hq/recentResults/components/outcomeChip/outcomeChip';
import { TeamLabel } from '@game/components/team/teamLabel/teamLabel';

const ROW = 'flex min-h-12 w-full items-center gap-2.5 px-4 text-left';

function GameLine({ game }: { game: TeamGame }) {
  const outcome = teamGameOutcome(game);
  return (
    <>
      {outcome !== null ? <OutcomeChip outcome={outcome} /> : <span className="w-6" />}
      <span className="w-14 text-xs text-muted-foreground">Week {game.week}</span>
      <span className="w-5 text-xs text-muted-foreground">{game.isHomeGame ? 'vs' : '@'}</span>
      <TeamLabel
        team={game.opponent}
        className="flex-1"
        textClassName="font-display font-semibold"
      />
      <span className="font-display font-bold tabular-nums">
        {outcome !== null ? teamGameScore(game) : teamGameResult(game)}
      </span>
      {game.playCount > 0 && (
        <span className="rounded-full bg-muted px-2 py-0.5 text-xs font-semibold text-muted-foreground">
          {game.playCount} plays
        </span>
      )}
    </>
  );
}

export function GameHistory({
  team,
  games,
  plays,
  selectedGameId,
  isLoadingPlays,
  onGameSelect,
}: GameHistoryProps) {
  return (
    <HqBlock title="Game history" meta="Open a game to see its plays" bodyClassName="p-0">
      <ul className="grid sm:grid-cols-2 lg:grid-cols-3 [&>li]:border-r">
        {games.map((game) => (
          <li key={game.id} className="-mt-px border-t">
            {game.playCount === 0 ? (
              <div className={ROW}>
                <GameLine game={game} />
              </div>
            ) : (
              <GamePlaysDialog
                team={team}
                game={game}
                open={selectedGameId === game.id}
                onOpenChange={(open) => onGameSelect?.(open ? game.id : null)}
                plays={plays}
                isLoading={isLoadingPlays}
                trigger={
                  <button
                    type="button"
                    className={`${ROW} hover:bg-muted/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring`}
                  >
                    <GameLine game={game} />
                  </button>
                }
              />
            )}
          </li>
        ))}
      </ul>
    </HqBlock>
  );
}
