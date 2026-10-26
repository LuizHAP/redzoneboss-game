import { DIVISIONS } from '../domains/schedule/nflRotation/nflRotation';
import type { ScheduleInput, ScheduleTeam } from '../domains/schedule/types';

// 32 teams in the NFL's divisions, each placed by its number (team 1 won the division).
export function scheduleLeagueForTest(year = 2027): ScheduleInput {
  const teams: ScheduleTeam[] = (['AFC', 'NFC'] as const).flatMap((conference) =>
    DIVISIONS.flatMap((division) =>
      [1, 2, 3, 4].map((n) => ({
        id: `${conference}-${division}-${n}`,
        conference,
        division,
        stadiumId: `s-${conference}-${division}-${n}`,
      }))
    )
  );
  return { year, teams, divisionRank: new Map(teams.map((t) => [t.id, Number(t.id.slice(-1))])) };
}
