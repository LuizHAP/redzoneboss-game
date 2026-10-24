import type { InviteRow } from './types';

const WEEK_MS = 7 * 24 * 60 * 60 * 1000;

export interface InviteTotals {
  invited: number;
  accounts: number;
  played: number;
  activeThisWeek: number;
}

/** The panel's numbers, over the invites that still count. */
export function inviteTotals(rows: InviteRow[], now: Date): InviteTotals {
  const active = rows.filter((row) => row.revokedAt === null);
  const weekAgo = now.getTime() - WEEK_MS;
  return {
    invited: active.length,
    accounts: active.filter((row) => row.hasAccount).length,
    played: active.filter((row) => row.gamesPlayed > 0).length,
    activeThisWeek: active.filter(
      (row) => row.lastGameAt !== null && new Date(row.lastGameAt).getTime() >= weekAgo
    ).length,
  };
}
