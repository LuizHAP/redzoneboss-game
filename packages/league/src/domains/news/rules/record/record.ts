import { gameSentence, statPhrase } from '../../newsFormat/performanceText';
import { PERFORMANCE_THRESHOLDS } from '../../newsThresholds/newsThresholds';
import { performanceSubject } from '../../seasonBests/seasonBests';
import { PERFORMANCE_STATS, type NewsDraft, type WeekNewsInput } from '../../types';

export function recordNews(input: WeekNewsInput): NewsDraft[] {
  const gamesById = new Map(input.games.map((game) => [game.id, game]));
  return PERFORMANCE_STATS.flatMap((stat) => {
    const bar = Math.max(input.bests[stat], PERFORMANCE_THRESHOLDS[stat] - 1);
    const beaten = input.lines.filter((line) => line[stat] > bar);
    const top = Math.max(0, ...beaten.map((line) => line[stat]));
    return beaten
      .filter((line) => line[stat] === top)
      .flatMap((line) => {
        const game = gamesById.get(line.gameId);
        const name = input.players.get(line.playerId) ?? null;
        const sentence = game ? gameSentence(game, line.teamId, input.teams) : null;
        if (name === null || sentence === null) return [];
        return [
          {
            type: 'record',
            importance: 3,
            title: `${name} sets a season best: ${statPhrase(stat, top)}`,
            body: `${sentence} The most in a game this season so far.`,
            teamIds: [line.teamId],
            playerIds: [line.playerId],
            gameId: line.gameId,
            subject: performanceSubject(line.gameId, line.playerId, stat, top),
            factKey: `player:${line.gameId}:${line.playerId}`,
          } satisfies NewsDraft,
        ];
      });
  });
}
