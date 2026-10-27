export interface WatchRoundScreenProps {
  week: number;
  totalWeeks: number;
  /** False on the 1 seed's bye: the team is still alive, so only watching is offered. */
  simulateRest: boolean;
}
