import type { TradeSquad } from '@endzone/shared/types/trade';

export interface TradeRosterPlayer {
  playerId: string;
  position: string;
  overall: number;
  age: number;
  status: string;
  salary: number;
  contractYears: number;
  renewalSalary: number | null;
  isStarter: boolean;
}

export type PayrollMode = 'current' | 'next_season';

export interface TradeSide {
  teamId: string;
  players: TradeRosterPlayer[];
  payrollMode: PayrollMode;
}

export interface Placement {
  playerId: string;
  squad: TradeSquad;
}
