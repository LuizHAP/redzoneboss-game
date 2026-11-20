import type { InterestLevel, MarketWindow } from './market';

export type RenewalStatus = 'to_renew' | 'renewed' | 'refused';

export const RENEWAL_REASONS = [
  'window_closed',
  'not_expiring',
  'already_renewed',
  'years_invalid',
  'salary_too_low',
  'no_cap_space',
  'interest_low',
] as const;
export type RenewalReason = (typeof RENEWAL_REASONS)[number];

export interface RenewalRow {
  playerId: string;
  name: string;
  position: string;
  overall: number;
  age: number;
  salary: number;
  askSalary: number;
  askYears: number;
  status: RenewalStatus;
  renewedSalary: number | null;
  renewedYears: number | null;
  refusal: 'warm' | 'cold' | null;
}

export interface RenewalsPage {
  window: MarketWindow;
  year: number;
  payroll: number;
  cap: number;
  floor: number;
  space: number;
  minimumSalary: number;
  rows: RenewalRow[];
  renewedCount: number;
  leavingCount: number;
}

export interface RenewalLeaving {
  playerId: string;
  name: string;
  position: string;
  overall: number;
  age: number;
  salary: number;
}

export interface RenewalsBlock {
  window: MarketWindow;
  total: number;
  renewed: number;
  space: number;
  leaving: number;
  leavingPlayers: RenewalLeaving[];
  topLeaving: {
    name: string;
    position: string;
    overall: number;
    askSalary: number;
    askYears: number;
  } | null;
}

export interface RenewalFactor {
  tag: 'money' | 'role' | 'record';
  tone: 'good' | 'mid' | 'bad';
}

export type RenewalResult =
  | { accepted: true; salary: number; years: number; space: number }
  | {
      accepted: false;
      reason: RenewalReason;
      missing?: number;
      interest?: InterestLevel;
      factors?: RenewalFactor[];
    };
