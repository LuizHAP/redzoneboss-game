import { gameOutcome } from '../../gameOutcome/gameOutcome';
import { teamFullName, teamNickname } from '../../newsFormat/newsFormat';
import { CLOSE_FINISH_MARGIN } from '../../newsThresholds/newsThresholds';
import type { NewsDraft, WeekNewsInput } from '../../types';

export function closeFinishNews(input: WeekNewsInput): NewsDraft[] {
  return input.games.flatMap((game) => {
    const outcome = gameOutcome(game);
    if (!outcome || outcome.margin !== CLOSE_FINISH_MARGIN) return [];
    const winner = teamNickname(input.teams, outcome.winnerId);
    const loser = teamNickname(input.teams, outcome.loserId);
    const winnerFull = teamFullName(input.teams, outcome.winnerId);
    if (winner === null || loser === null || winnerFull === null) return [];
    return [
      {
        type: 'result',
        importance: 1,
        title: `${winner} edge ${loser} ${outcome.winnerScore}-${outcome.loserScore}`,
        body: `${winnerFull} won by a single point.`,
        teamIds: [outcome.winnerId, outcome.loserId],
        playerIds: [],
        gameId: game.id,
        subject: game.id,
        factKey: `game:${game.id}`,
      },
    ];
  });
}
