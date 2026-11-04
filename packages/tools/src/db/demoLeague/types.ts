export interface DemoTeam {
  id: string;
  city: string;
  abbreviation: string;
  stadiumId: string;
  stadiumName: string;
  stadiumCity?: string;
}

export interface DemoPlayerName {
  playerId: string;
  firstName: string;
  lastName: string;
}

export interface CheckedTeam {
  city: string;
  name: string;
  abbreviation: string;
  stadiumName: string;
}

export interface CheckedLeague {
  teams: CheckedTeam[];
  playerNames: string[];
}

export interface RealTeam {
  city: string;
  name: string;
  abbreviation: string;
}

export interface RealMarks {
  teams: RealTeam[];
  stadiumNames: string[];
  stadiumWords: string[];
  athleteNames: string[];
}

export type RealMarkKind = 'teamName' | 'abbreviation' | 'stadium' | 'athlete' | 'duplicate';

export interface RealMark {
  kind: RealMarkKind;
  demoValue: string;
  realValue: string;
}

export interface DemoLeagueIdentity {
  leagueName: string;
  leagueShortName: string;
  afcName: string;
  nfcName: string;
  afcFullName: string;
  nfcFullName: string;
  finalGameName: string;
}
