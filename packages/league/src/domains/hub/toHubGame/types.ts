import type { PlayoffRound } from '@endzone/shared/types/season';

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

export interface HubLeagueTeam extends HubTeamRow {
  conference: 'AFC' | 'NFC';
  division: 'North' | 'South' | 'East' | 'West';
}

export type HubGameTeam = HubTeamRow & Partial<Pick<HubLeagueTeam, 'conference' | 'division'>>;

export interface HubGameRow {
  id: string;
  week: number;
  status: GameStatus;
  scheduledDate: string;
  homeTeamId: string;
  awayTeamId: string;
  homeScore: number | null;
  awayScore: number | null;
  playoffRound: PlayoffRound | null;
  quarter?: number;
  timeRemaining?: string | null;
  stadiumName?: string | null;
}

export interface TeamRecord {
  wins: number;
  losses: number;
  ties: number;
  playoffSeed?: number | null;
}
