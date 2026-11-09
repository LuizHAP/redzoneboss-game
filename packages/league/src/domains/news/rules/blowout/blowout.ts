import { gameOutcome } from '../../gameOutcome/gameOutcome';
import { teamFullName, teamNickname } from '../../newsFormat/newsFormat';
import { BLOWOUT_MARGIN, BLOWOUT_TOP_STORY_MARGIN } from '../../newsThresholds/newsThresholds';
import type { NewsDraft, WeekNewsInput } from '../../types';

export function blowoutNews(input: WeekNewsInput): NewsDraft[] {
  const outcomes = input.games.flatMap((game) => {
    const outcome = gameOutcome(game);
    return outcome ? [{ game, outcome }] : [];
  });
  const widest = Math.max(0, ...outcomes.map(({ outcome }) => outcome.margin));

  return outcomes.flatMap(({ game, outcome }) => {
    const winner = teamNickname(input.teams, outcome.winnerId);
    const loser = teamNickname(input.teams, outcome.loserId);
    const winnerFull = teamFullName(input.teams, outcome.winnerId);
    if (outcome.margin < BLOWOUT_MARGIN || winner === null || loser === null || winnerFull === null)
      return [];
    const topStory = outcome.margin === widest && outcome.margin >= BLOWOUT_TOP_STORY_MARGIN;
    return [
      {
        type: 'result',
        importance: topStory ? 3 : 2,
        title: `${winner} crush ${loser} ${outcome.winnerScore}-${outcome.loserScore}`,
        body: topStory
          ? `${winnerFull} won by ${outcome.margin} points, the widest margin of the week.`
          : `${winnerFull} won by ${outcome.margin} points.`,
        teamIds: [outcome.winnerId, outcome.loserId],
        playerIds: [],
        gameId: game.id,
        subject: game.id,
        factKey: `game:${game.id}`,
      },
    ];
  });
}
