import type { TeamSummary } from '@game/server/data/league/types';
import type { ScheduleGame } from '@game/server/data/schedule/types';
import type { CurrentSeason } from '@game/server/data/season/types';

export const regularSeason: CurrentSeason = {
  id: 'season-1',
  year: 2026,
  careerId: null,
  name: '2026 NFL Season',
  status: 'regular',
  startDate: null,
  endDate: null,
  currentWeek: 3,
  totalWeeks: 18,
  createdAt: '2026-09-01',
  updatedAt: '2026-09-01',
};

export function scheduleTeam(id: string, name: string): TeamSummary {
  return {
    id,
    name,
    city: 'City',
    abbreviation: name.slice(0, 3).toUpperCase(),
    conference: 'NFC',
    division: 'North',
    primaryColor: '#203731',
    secondaryColor: '#FFB612',
  };
}

export function scheduleGame(
  id: string,
  home: TeamSummary,
  away: TeamSummary,
  week = 3
): ScheduleGame {
  return {
    id,
    homeTeamId: home.id,
    awayTeamId: away.id,
    stadiumId: 'stadium-1',
    seasonId: regularSeason.id,
    scheduledDate: '2026-09-20T17:00:00.000Z',
    week,
    status: 'scheduled',
    homeScore: 0,
    awayScore: 0,
    quarter: 0,
    timeRemaining: '15:00',
    homeTeam: home,
    awayTeam: away,
    stadium: { id: 'stadium-1', name: 'Lambeau Field', city: 'Green Bay' },
  };
}
