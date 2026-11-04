import type { playerStatuses, positions } from '@endzone/database/schema/players';

export type GamePosition = (typeof positions)[number];
export type PlayerStatus = (typeof playerStatuses)[number];
export type CsvRow = Record<string, string>;
export type BaseDefense = '3-4' | '4-3';

export interface RosterEntry {
  id: string;
  teamId: string;
  status: PlayerStatus;
  source: CsvRow;
}

export interface DepthSlot {
  slot: string;
  rank: number;
}

export interface TeamDepthChart {
  baseDefense: BaseDefense;
  slots: Map<string, DepthSlot>;
}

export interface MappedPlayer extends RosterEntry {
  position: GamePosition;
  depthRank: number | null;
}

export interface SlotBorrow {
  teamId: string;
  playerId: string;
  from: GamePosition;
  to: GamePosition;
}

export interface PlayerSignals {
  depth: number;
  snaps?: number | undefined;
  contract?: number | undefined;
  production?: number | undefined;
  draft?: number | undefined;
}

export interface ContractRecord {
  gsisId: string;
  isActive: boolean;
  yearSigned: number;
  years: number;
  apy: number;
  apyCapPct: number;
  capNumbers: Map<number, number>;
}

export interface ContractTerms {
  salary: number;
  contractYears: number;
}

export interface RatedPlayer extends MappedPlayer {
  overallRating: number;
  isStarter: boolean;
  depthChartPosition: number | null;
}

export interface ImportedPlayer {
  id: string;
  firstName: string;
  lastName: string;
  position: GamePosition;
  teamId: string;
  number: number;
  photoUrl: string | null;
  age: number;
  height: number;
  weight: number;
  college: string;
  experience: number;
  overallRating: number;
  salary: number;
  contractYears: number;
  status: PlayerStatus;
  isStarter: boolean;
  depthChartPosition: number | null;
}
