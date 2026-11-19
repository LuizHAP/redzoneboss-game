import {
  BACKUPS,
  MISSING_BACKUP,
  MISSING_STARTER,
  OLD_AGE,
  OLD_STARTER,
  STARTERS,
} from './constants';

export interface NeedPlayer {
  position: string;
  overall: number;
  age: number;
}

export interface NeedDetail {
  missingStarters: number;
  missingBackups: number;
  oldStarters: number;
  score: number;
}

export function teamNeedDetails(players: NeedPlayer[]): Map<string, NeedDetail> {
  const needs = new Map<string, NeedDetail>();
  for (const [position, starters] of Object.entries(STARTERS)) {
    const atPosition = players
      .filter((player) => player.position === position)
      .sort((a, b) => b.overall - a.overall);
    const missingStarters = Math.max(0, starters - atPosition.length);
    const missingBackups = Math.max(0, starters + BACKUPS - atPosition.length) - missingStarters;
    const oldStarters = atPosition.slice(0, starters).filter((p) => p.age >= OLD_AGE).length;
    const score =
      missingStarters * MISSING_STARTER +
      missingBackups * MISSING_BACKUP +
      oldStarters * OLD_STARTER;
    if (score > 0) needs.set(position, { missingStarters, missingBackups, oldStarters, score });
  }
  return needs;
}

export function teamNeeds(players: NeedPlayer[]): Map<string, number> {
  return new Map(
    [...teamNeedDetails(players)].map(([position, detail]) => [position, detail.score])
  );
}
