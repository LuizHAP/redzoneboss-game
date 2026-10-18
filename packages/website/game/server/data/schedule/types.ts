import type { Game } from '@endzone/database/schema/games';

import type { TeamSummary } from '../league/types';

export interface ScheduleStadium {
  id: string;
  name: string;
  city: string;
}

export type ScheduleGame = Pick<
  Game,
  | 'id'
  | 'homeTeamId'
  | 'awayTeamId'
  | 'stadiumId'
  | 'seasonId'
  | 'scheduledDate'
  | 'week'
  | 'status'
  | 'homeScore'
  | 'awayScore'
  | 'quarter'
  | 'timeRemaining'
> & {
  homeTeam: TeamSummary;
  awayTeam: TeamSummary;
  stadium: ScheduleStadium;
};
