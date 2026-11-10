import { gameSentence, statHeadline } from '../../newsFormat/performanceText';
import { PERFORMANCE_THRESHOLDS } from '../../newsThresholds/newsThresholds';
import { performanceSubject } from '../../seasonBests/seasonBests';
import { PERFORMANCE_STATS, type NewsDraft, type WeekNewsInput } from '../../types';

export function performanceNews(input: WeekNewsInput): NewsDraft[] {
  const gamesById = new Map(input.games.map((game) => [game.id, game]));
  return input.lines.flatMap((line) => {
    const game = gamesById.get(line.gameId);
    const name = input.players.get(line.playerId) ?? null;
    if (!game || name === null) return [];
    const sentence = gameSentence(game, line.teamId, input.teams);
    const qualifying = PERFORMANCE_STATS.filter(
      (stat) => line[stat] >= PERFORMANCE_THRESHOLDS[stat]
    ).sort((a, b) => line[b] / PERFORMANCE_THRESHOLDS[b] - line[a] / PERFORMANCE_THRESHOLDS[a]);
    const stat = qualifying[0];
    if (stat === undefined || sentence === null) return [];
    return [
      {
        type: 'performance',
        importance: 2,
        title: statHeadline(name, stat, line[stat]),
        body: sentence,
        teamIds: [line.teamId],
        playerIds: [line.playerId],
        gameId: line.gameId,
        subject: performanceSubject(line.gameId, line.playerId, stat, line[stat]),
        factKey: `player:${line.gameId}:${line.playerId}`,
      },
    ];
  });
}
