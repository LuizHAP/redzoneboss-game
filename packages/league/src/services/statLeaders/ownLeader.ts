import type { LeaderEntry } from './types';

export function ownLeader(rows: LeaderEntry[], teamId: string): LeaderEntry | null {
  return rows.find((row) => row.teamId === teamId) ?? null;
}
