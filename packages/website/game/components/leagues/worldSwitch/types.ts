export interface WorldSwitchProps {
  active: 'league' | 'solo';
  leagueName: string;
  /** False when the account has no solo career to go back to; unknown (undefined) in the career bar */
  hasSolo?: boolean;
}
