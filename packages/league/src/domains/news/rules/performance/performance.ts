import { teamFullName } from '../../newsFormat/newsFormat';
import { gameClause, statHeadline, statPhrase } from '../../newsFormat/performanceText';
import { PERFORMANCE_THRESHOLDS } from '../../newsThresholds/newsThresholds';
import { performanceSubject } from '../../seasonBests/seasonBests';
import { PERFORMANCE_STATS, type NewsDraft, type WeekNewsInput } from '../../types';

export function performanceNews(input: WeekNewsInput): NewsDraft[] {
  const gamesById = new Map(input.games.map((game) => [game.id, game]));
  return input.lines.flatMap((line) => {
    const game = gamesById.get(line.gameId);
    const name = input.players.get(line.playerId) ?? null;
    const team = teamFullName(input.teams, line.teamId);
    if (!game || name === null || team === null) return [];
    const clause = gameClause(game, line.teamId, input.teams);
    const qualifying = PERFORMANCE_STATS.filter(
      (stat) => line[stat] >= PERFORMANCE_THRESHOLDS[stat]
    ).sort((a, b) => line[b] / PERFORMANCE_THRESHOLDS[b] - line[a] / PERFORMANCE_THRESHOLDS[a]);
    const stat = qualifying[0];
    if (stat === undefined || clause === null) return [];
    return [
      {
        type: 'performance',
        importance: 2,
        title: statHeadline(name, stat, line[stat]),
        body: `${name} had ${statPhrase(stat, line[stat])} for ${team} ${clause}.`,
        teamIds: [line.teamId],
        playerIds: [line.playerId],
        gameId: line.gameId,
        subject: performanceSubject(line.gameId, line.playerId, stat, line[stat]),
        factKey: `player:${line.gameId}:${line.playerId}`,
      },
    ];
  });
}
