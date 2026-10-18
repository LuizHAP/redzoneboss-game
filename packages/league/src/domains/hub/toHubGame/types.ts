import type { GameStatus } from '../../../repositories/game/iGameRepository';

export interface HubTeamRow {
  id: string;
  city: string;
  name: string;
  abbreviation: string;
  primaryColor: string;
  secondaryColor: string;
  logoUrl: string | null;
}

export interface HubGameRow {
  id: string;
  week: number;
  status: GameStatus;
  scheduledDate: string;
  homeTeamId: string;
  awayTeamId: string;
  homeScore: number | null;
  awayScore: number | null;
}

export interface TeamRecord {
  wins: number;
  losses: number;
  ties: number;
}
