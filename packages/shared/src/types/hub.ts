export interface HubTeamSummary {
  id: string;
  city: string;
  name: string;
  abbreviation: string;
  primaryColor: string;
  secondaryColor: string;
  logoUrl: string | null;
}

export interface HubTeam extends HubTeamSummary {
  conference: 'AFC' | 'NFC';
  division: 'North' | 'South' | 'East' | 'West';
  stadium: { name: string; capacity: number } | null;
}

export interface HubSeason {
  id: string;
  year: number;
  status: 'upcoming' | 'preseason' | 'regular' | 'playoffs' | 'completed';
  currentWeek: number;
  totalWeeks: number;
}

export interface HubRecord {
  wins: number;
  losses: number;
  ties: number;
  pointsFor: number;
  pointsAgainst: number;
  divisionPosition: number | null;
}

export interface HubGameSide {
  team: HubTeamSummary;
  record: { wins: number; losses: number; ties: number };
  score: number;
}

export interface HubGame {
  id: string;
  week: number;
  status: 'scheduled' | 'in_progress' | 'completed' | 'postponed';
  scheduledDate: string;
  home: HubGameSide;
  away: HubGameSide;
}

export type HubWeekCardState = 'gameDay' | 'inProgress' | 'weekDone' | 'noGames';

export interface HubWeekCard {
  state: HubWeekCardState;
  game: HubGame | null;
  nextGame: HubGame | null;
  strength: { home: number; away: number } | null;
}

export interface HubStandingRow {
  team: HubTeamSummary;
  wins: number;
  losses: number;
  ties: number;
  pointsFor: number;
  pointsAgainst: number;
  winPercentage: number;
  pointDifferential: number;
  position: number;
}

export interface HubTopPlayer {
  id: string;
  firstName: string;
  lastName: string;
  position: string;
  number: number;
  overall: number;
}

export interface HubRoster {
  count: number;
  averageOverall: number;
  topPlayers: HubTopPlayer[];
  payroll: number;
  salaryCap: number;
}

export interface HubSnapshot {
  team: HubTeam;
  season: HubSeason | null;
  record: HubRecord;
  weekCard: HubWeekCard | null;
  weekGames: HubGame[];
  results: HubGame[];
  upcoming: HubGame[];
  division: HubStandingRow[];
  roster: HubRoster;
}
