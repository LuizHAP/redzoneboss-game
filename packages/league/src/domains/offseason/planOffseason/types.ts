export interface OffseasonPlayer {
  playerId: string;
  position: string;
  teamId: string | null;
  status: string;
  number: number;
  age: number;
  experience: number;
  rating: number;
  contractYears: number;
  gamesPlayed: number;
  isStarter: boolean;
  depthChartPosition: number | null;
  // The coach's pending renewal, read only for the offseason that applies it.
  renewalSalary?: number | null;
  renewalYears?: number | null;
}

export interface PlayerChange {
  player: OffseasonPlayer;
  age: number;
  experience: number;
  ratingAfter: number;
  contractYears: number;
  // Set only for a contract the coach renewed; null keeps the salary the player has.
  salary?: number | null;
  retires: boolean;
}
