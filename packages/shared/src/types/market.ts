import type { RosterNeed, WeekOneRoster } from './rosterNeeds';

export type MarketWindow = 'open' | 'in_season' | 'closed';

export const OFFER_REASONS = [
  'interest_low',
  'no_cap_space',
  'roster_full',
  'salary_too_low',
  'years_invalid',
  'window_closed',
  'not_free',
] as const;
export type OfferReason = (typeof OFFER_REASONS)[number];

export const RELEASE_REASONS = [
  'min_active',
  'last_qb',
  'last_k',
  'last_p',
  'not_on_team',
] as const;
export type ReleaseReason = (typeof RELEASE_REASONS)[number];

export type InterestLevel = 'cold' | 'warm' | 'hot';

export interface CapContract {
  playerId: string;
  name: string;
  position: string;
  overall: number;
  age: number;
  salary: number;
  yearsLeft: number;
}

export interface CapSummary {
  payroll: number;
  cap: number;
  floor: number;
  space: number;
  belowFloorBy: number | null;
  expiring: CapContract[];
  topSalaries: CapContract[];
}

export interface FreeAgentRow {
  playerId: string;
  name: string;
  position: string;
  overall: number;
  age: number;
  askSalary: number;
  askYears: number;
  unsignedWeeks: number;
}

export type MarketView = 'all' | 'recommended';

export interface MarketFilters {
  position: string | null;
  minOverall: number;
  maxAge: number | null;
  view: MarketView;
}

export type OfferResult =
  | { accepted: true; salary: number; years: number; squad: 'active' | 'practice_squad' }
  | { accepted: false; reason: OfferReason; missing?: number };

export interface MarketPage {
  window: MarketWindow;
  cap: CapSummary;
  freeAgents: FreeAgentRow[];
  filters: MarketFilters;
  needs: RosterNeed[];
  weekOne: WeekOneRoster | null;
}

export interface MarketBlock {
  window: MarketWindow;
  space: number;
  freeAgentCount: number;
}
