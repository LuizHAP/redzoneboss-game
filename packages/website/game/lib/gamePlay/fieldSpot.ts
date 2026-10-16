import type { TeamSide, WordPart } from './replayTypes';

/** A yard line in the offense's frame as the field reads it, "PIT 41": its side, then the number. */
export function spotParts(yard: number, offense: TeamSide, defense: TeamSide): WordPart[] {
  const at = Math.min(99, Math.max(1, Math.round(yard)));
  if (at === 50) return ['MIDFIELD'];
  return at < 50 ? [{ team: offense }, ` ${at}`] : [{ team: defense }, ` ${100 - at}`];
}
