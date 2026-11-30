export const INJURY_NAMES = [
  'ankle',
  'hamstring',
  'concussion',
  'shoulder',
  'knee',
  'torn ACL',
] as const;
export type InjuryName = (typeof INJURY_NAMES)[number];

/** A player hurt on a play; weeks is null for a season-ending injury */
export interface GameInjury {
  playerId: string;
  playerName: string;
  teamId: string;
  position: string;
  name: InjuryName;
  weeks: number | null;
  starter: boolean;
  playCount: number;
  /** Drawn on a returned kickoff that followed the play, not on the play itself */
  afterKickoff?: boolean;
}
