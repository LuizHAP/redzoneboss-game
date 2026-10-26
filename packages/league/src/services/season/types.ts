import type { TeamWithStats } from '../../repositories/season/iSeasonRepository';

export interface AdvanceSeasonWeekRequest {
  seasonId?: string | undefined;
  /** The week the caller closes; without it, the season's stored week. */
  week?: number | undefined;
}

export interface CreateSeasonRequest {
  year?: number | undefined;
  name?: string | undefined;
  /** Pins the season in game_settings, so test seasons do not take over the player's league. */
  setAsCurrent?: boolean | undefined;
}

export type SeededTeamWithStats = TeamWithStats & {
  seed: number;
  type: 'division_winner' | 'wild_card';
};

export interface ConferenceSeeding {
  seeding: SeededTeamWithStats[];
  divisionWinners: TeamWithStats[];
  wildCards: TeamWithStats[];
}

export interface PlayoffSeeding {
  seasonId: string;
  afc: ConferenceSeeding;
  nfc: ConferenceSeeding;
}

export interface PlayoffBracket {
  playoffGamesGenerated: number;
  afcSeeding: Array<{ seed: number; team: string; abbreviation: string }>;
  nfcSeeding: Array<{ seed: number; team: string; abbreviation: string }>;
}
