import type { Random } from '../../offseason/types';
import { assignWeeks } from '../assignWeeks/assignWeeks';
import { nflOpponents } from '../nflOpponents/nflOpponents';
import type { ScheduledGame, ScheduleInput } from '../types';
import { ScheduleGenerationError, validateSchedule } from '../validateSchedule/validateSchedule';

const RESTARTS = 200;
const DAY_MS = 24 * 60 * 60 * 1000;

// Week 1 opens on the Thursday after Labor Day, the first Monday of September.
export function weekOneDate(year: number): Date {
  const first = new Date(Date.UTC(year, 8, 1));
  const laborDay = 1 + ((8 - first.getUTCDay()) % 7);
  return new Date(Date.UTC(year, 8, laborDay + 3));
}

export function generateNflSchedule(input: ScheduleInput, random: Random): ScheduledGame[] {
  const matchups = nflOpponents(input);
  const stadiumOf = new Map(input.teams.map((t) => [t.id, t.stadiumId]));
  const opening = weekOneDate(input.year).getTime();
  for (let attempt = 0; attempt < RESTARTS; attempt++) {
    const weeks = assignWeeks(
      input.teams.map((t) => t.id),
      matchups,
      random
    );
    if (weeks === null) continue;
    const games = matchups.map((m) => ({
      week: weeks.get(m)!,
      homeTeamId: m.homeTeamId,
      awayTeamId: m.awayTeamId,
      stadiumId: stadiumOf.get(m.homeTeamId)!,
      scheduledDate: new Date(opening + (weeks.get(m)! - 1) * 7 * DAY_MS).toISOString(),
    }));
    validateSchedule(games, input.teams);
    return games;
  }
  throw new ScheduleGenerationError(`No schedule after ${RESTARTS} draws`);
}
