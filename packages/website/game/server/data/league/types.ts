export type Conference = 'AFC' | 'NFC';
export type Division = 'North' | 'South' | 'East' | 'West';

export interface TeamSummary {
  id: string;
  name: string;
  city: string;
  abbreviation: string;
  conference: Conference;
  division: Division;
  primaryColor: string;
  secondaryColor: string;
  logoUrl?: string;
}

export interface Franchise extends TeamSummary {
  stadiumId: string;
}

export interface FranchiseStadium {
  id: string;
  name: string;
  city: string;
  state: string;
  capacity: number;
  surfaceType: 'grass' | 'turf';
  roofType: 'open' | 'dome' | 'retractable';
}

export interface FranchiseDetails extends Franchise {
  stadium: FranchiseStadium | null;
}

export interface FranchisePlayer {
  id: string;
  firstName: string;
  lastName: string;
  position: string;
  number: number;
  overallRating: number;
}
