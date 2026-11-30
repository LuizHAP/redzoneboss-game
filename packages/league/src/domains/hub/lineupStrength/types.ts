export interface LineupPlayer {
  id: string;
  position: string;
  overallRating: number;
  isStarter: boolean;
  injured?: boolean;
}
