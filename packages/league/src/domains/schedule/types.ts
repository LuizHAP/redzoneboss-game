export type Conference = 'AFC' | 'NFC';
export type Division = 'East' | 'North' | 'South' | 'West';

export interface ScheduleTeam {
  id: string;
  conference: Conference;
  division: Division;
  stadiumId: string;
}

export interface ScheduleInput {
  year: number;
  teams: ScheduleTeam[];
  // Last season's place in the division (1-4), which picks the same-place opponents.
  divisionRank: Map<string, number>;
}

export type MatchupKind = 'division' | 'intra' | 'inter' | 'samePlace' | 'seventeenth';

export interface Matchup {
  homeTeamId: string;
  awayTeamId: string;
  kind: MatchupKind;
}

export interface ScheduledGame {
  week: number;
  homeTeamId: string;
  awayTeamId: string;
  stadiumId: string;
  scheduledDate: string;
}

export const REGULAR_SEASON_WEEKS = 18;
export const BYE_WEEKS = { first: 5, last: 14 } as const;
