export type Conference = 'AFC' | 'NFC';

export interface SeededTeam {
  teamId: string;
  conference: Conference;
  seed: number;
  stadiumId: string;
  // Breaks a Super Bowl between equal seeds: the better regular season hosts.
  winPercentage?: number;
}

export interface Pairing {
  homeTeamId: string;
  awayTeamId: string;
  stadiumId: string;
}
