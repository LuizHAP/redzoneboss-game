export interface TradeWindow {
  state: 'open' | 'closed';
  deadlineWeek: number;
  closesThisWeek: boolean;
  /** Regular season weeks left before the deadline, this one included; null outside the season */
  weeksLeft: number | null;
}

export type TradeSquad = 'active' | 'practice_squad';

export interface TradePlayerRow {
  playerId: string;
  name: string;
  position: string;
  overall: number;
  age: number;
  salary: number;
  contractYears: number;
  status: string;
  /** The coach's pending renewal, which counts in next season's payroll */
  renewalSalary: number | null;
}

export interface TradePartner {
  teamId: string;
  name: string;
  /** The nickname alone, as the banners say it: Saints */
  shortName: string;
  abbreviation: string;
  record: string;
}

export interface TradeTeamSide extends TradePartner {
  payrollMode: 'current' | 'next_season';
  /** The payroll the cap check uses: next season's for the coach in the offseason */
  payroll: number;
  activeCount: number;
  practiceSquadCount: number;
  players: TradePlayerRow[];
}

export interface TradeProposalView {
  proposalId: string;
  team: TradePartner;
  receive: TradePlayerRow;
  give: TradePlayerRow;
  capSpaceAfter: number;
  expiresAfterWeek: number | null;
}

export interface TradesPage {
  window: TradeWindow;
  cap: number;
  coach: TradeTeamSide;
  partner: TradeTeamSide;
  partners: TradePartner[];
  proposals: TradeProposalView[];
}

export interface TradeProposalSummary {
  proposalId: string;
  teamName: string;
  receive: { name: string; position: string; overall: number };
  give: { name: string; position: string; overall: number };
  expiresAfterWeek: number | null;
}

export interface TradeProposalsBlock {
  count: number;
  proposals: TradeProposalSummary[];
  window: TradeWindow;
}

export const TRADE_REASONS = [
  'window_closed',
  'game_in_progress',
  'same_team',
  'unknown_team',
  'empty_side',
  'too_many_players',
  'duplicate_player',
  'not_on_team',
  'over_cap',
  'roster_over',
  'roster_short',
  'not_pending',
] as const;
export type TradeReason = (typeof TRADE_REASONS)[number];

export type TradeGap = 'close' | 'far';

export interface TradeInvalid {
  reason: TradeReason;
  teamId?: string;
  /** For `over_cap`: how far above the cap the team would be */
  missing?: number;
  /** For `roster_short`: the required positions the team would lose */
  lacking?: string[];
  /** For `roster_short` and `roster_over`: the team's active players after the trade */
  active?: number;
}

export type TradeResult =
  | { accepted: true }
  | { accepted: false; reason: 'refused'; gap: TradeGap }
  | ({ accepted: false } & TradeInvalid);

export type ProposalAnswerResult =
  | { answer: 'accepted' }
  | { answer: 'declined' }
  | ({ answer: 'invalid' } & TradeInvalid);
