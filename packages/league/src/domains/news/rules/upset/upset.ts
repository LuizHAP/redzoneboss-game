import { gameOutcome } from '../../gameOutcome/gameOutcome';
import {
  formatRecord,
  gamesPlayed,
  teamFullName,
  teamNickname,
  winRate,
} from '../../newsFormat/newsFormat';
import {
  UPSET_MIN_GAMES,
  UPSET_RATE_GAP,
  UPSET_TOP_STORY_GAP,
} from '../../newsThresholds/newsThresholds';
import type { NewsDraft, WeekNewsInput } from '../../types';

const round = (value: number) => Math.round(value * 1000) / 1000;

export function upsetNews(input: WeekNewsInput): NewsDraft[] {
  return input.games.flatMap((game) => {
    const outcome = gameOutcome(game);
    if (!outcome) return [];
    const winnerRecord = input.records.get(outcome.winnerId);
    const loserRecord = input.records.get(outcome.loserId);
    if (!winnerRecord || !loserRecord) return [];
    if (gamesPlayed(winnerRecord) < UPSET_MIN_GAMES || gamesPlayed(loserRecord) < UPSET_MIN_GAMES) {
      return [];
    }
    const gap = round(winRate(loserRecord) - winRate(winnerRecord));
    const winner = teamNickname(input.teams, outcome.winnerId);
    const loser = teamNickname(input.teams, outcome.loserId);
    const winnerFull = teamFullName(input.teams, outcome.winnerId);
    const loserFull = teamFullName(input.teams, outcome.loserId);
    if (
      gap < UPSET_RATE_GAP ||
      winner === null ||
      loser === null ||
      winnerFull === null ||
      loserFull === null
    )
      return [];
    return [
      {
        type: 'result',
        importance: gap >= UPSET_TOP_STORY_GAP ? 3 : 2,
        title: `${winner} stun ${loser} ${outcome.winnerScore}-${outcome.loserScore}`,
        body: `${winnerFull} (${formatRecord(winnerRecord)} before the week) beat ${loserFull} (${formatRecord(loserRecord)}).`,
        teamIds: [outcome.winnerId, outcome.loserId],
        playerIds: [],
        gameId: game.id,
        subject: game.id,
        factKey: `game:${game.id}`,
      },
    ];
  });
}
