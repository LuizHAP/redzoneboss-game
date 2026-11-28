export interface MarketTeam {
  id: string;
  city: string;
  name: string;
}

export interface MarketPlayerFact {
  playerId: string;
  name: string;
  position: string;
  overall: number;
}

export interface SigningMove {
  playerId: string;
  teamId: string;
  position: string;
  overall: number;
  years: number;
  squad: 'active' | 'practice_squad';
}

export interface TradeSide {
  teamId: string;
  received: MarketPlayerFact[];
}

export interface RenewalMove {
  playerId: string;
  teamId: string;
  position: string;
  ratingAfter: number;
  years: number;
  isStarter: boolean;
  retires: boolean;
  contractYears: number;
}

export type ActiveRatings = Map<string, Record<string, number[]>>;
