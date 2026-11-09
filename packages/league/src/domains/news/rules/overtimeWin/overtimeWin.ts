import { gameOutcome } from '../../gameOutcome/gameOutcome';
import { teamFullName, teamNickname } from '../../newsFormat/newsFormat';
import type { NewsDraft, WeekNewsInput } from '../../types';

export function overtimeWinNews(input: WeekNewsInput): NewsDraft[] {
  return input.games.flatMap((game) => {
    const outcome = gameOutcome(game);
    if (!game.overtime || !outcome) return [];
    const winner = teamNickname(input.teams, outcome.winnerId);
    const loser = teamNickname(input.teams, outcome.loserId);
    const winnerFull = teamFullName(input.teams, outcome.winnerId);
    if (winner === null || loser === null || winnerFull === null) return [];
    return [
      {
        type: 'result',
        importance: 2,
        title: `${winner} beat ${loser} ${outcome.winnerScore}-${outcome.loserScore} in overtime`,
        body: `The game went past regulation before ${winnerFull} won by ${outcome.margin}.`,
        teamIds: [outcome.winnerId, outcome.loserId],
        playerIds: [],
        gameId: game.id,
        subject: game.id,
        factKey: `game:${game.id}`,
      },
    ];
  });
}
