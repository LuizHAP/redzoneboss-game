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
}

export interface PlayerChange {
  player: OffseasonPlayer;
  age: number;
  experience: number;
  ratingAfter: number;
  contractYears: number;
  retires: boolean;
}
