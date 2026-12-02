export interface WaitingSeat {
  userId: string;
  teamId: string | null;
  readyWeek: number | null;
}

export interface WaitingSeason {
  status: string;
  currentWeek: number;
}

export interface ClubFinish {
  playoffSeed: number | null;
  playoffFinish: string | null;
}

export interface HumansWaiting {
  seatCount: number;
  waiting: WaitingSeat[];
}
