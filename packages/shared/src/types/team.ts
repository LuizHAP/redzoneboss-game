export interface Team {
  id: string;
  name: string;
  city: string;
  abbreviation: string;
  conference: 'AFC' | 'NFC';
  division: 'North' | 'South' | 'East' | 'West';
  logoUrl?: string;
  primaryColor: string;
  secondaryColor: string;
  stadiumId: string;
}

export interface Stadium {
  id: string;
  name: string;
  city: string;
  state: string;
  capacity: number;
  surfaceType: 'grass' | 'turf';
  roofType: 'open' | 'dome' | 'retractable';
}

export interface TeamStats {
  teamId: string;
  seasonYear: number;
  wins: number;
  losses: number;
  ties: number;
  pointsFor: number;
  pointsAgainst: number;
  divisionRank: number;
  conferenceRank: number;
}
