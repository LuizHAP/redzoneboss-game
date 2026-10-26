import { BYE_WEEKS, REGULAR_SEASON_WEEKS, type ScheduledGame, type ScheduleTeam } from '../types';

export class ScheduleGenerationError extends Error {}

// The NFL structure every generated season must have; a broken one is never saved.
export function validateSchedule(games: ScheduledGame[], teams: ScheduleTeam[]): void {
  const fail = (message: string) => {
    throw new ScheduleGenerationError(message);
  };
  if (games.length !== 272) fail(`${games.length} games instead of 272`);
  for (const team of teams) {
    const own = games.filter((g) => g.homeTeamId === team.id || g.awayTeamId === team.id);
    const weeks = new Set(own.map((g) => g.week));
    if (own.length !== 17) fail(`${team.id} plays ${own.length} games`);
    if (weeks.size !== 17) fail(`${team.id} plays twice in a week`);
    if ([...weeks].some((w) => w < 1 || w > REGULAR_SEASON_WEEKS))
      fail(`${team.id} plays outside the season`);
    const bye = Array.from({ length: REGULAR_SEASON_WEEKS }, (_, i) => i + 1).find(
      (w) => !weeks.has(w)
    )!;
    if (bye < BYE_WEEKS.first || bye > BYE_WEEKS.last)
      fail(`${team.id} has its bye in week ${bye}`);
    const home = own.filter((g) => g.homeTeamId === team.id).length;
    if (home < 8 || home > 9) fail(`${team.id} has ${home} home games`);
    const rivals = teams.filter(
      (t) => t.conference === team.conference && t.division === team.division && t.id !== team.id
    );
    for (const rival of rivals) {
      const meetings = own.filter((g) => g.homeTeamId === rival.id || g.awayTeamId === rival.id);
      if (meetings.length !== 2 || meetings[0]!.homeTeamId === meetings[1]!.homeTeamId) {
        fail(`${team.id} does not play ${rival.id} home and away`);
      }
    }
  }
}
