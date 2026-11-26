import type { ProspectRow, ProspectStatus } from './types';

/** How many prospects off X the owner reviews in a week (his default of 2026-11-25). */
export const WEEKLY_QUEUE_SIZE = 10;

/** The stages a prospect off X waits in until it is contacted by hand. */
export const QUEUE_STATUSES = [
  'new',
  'qualified',
  'approved',
] as const satisfies readonly ProspectStatus[];

/**
 * The week's queue: prospects off X not yet contacted, the approved (ready to send) first, then
 * by score. The Grok bot's X accounts have their own flow and never enter it.
 */
export function weeklyQueue(rows: ProspectRow[], size = WEEKLY_QUEUE_SIZE): ProspectRow[] {
  const waiting = rows.filter(
    (row) => row.channel !== 'x' && (QUEUE_STATUSES as readonly string[]).includes(row.status)
  );
  const rank = (row: ProspectRow) => (row.status === 'approved' ? 0 : 1);
  return waiting
    .map((row, index) => ({ row, index }))
    .sort((a, b) => rank(a.row) - rank(b.row) || b.row.score - a.row.score || a.index - b.index)
    .slice(0, size)
    .map(({ row }) => row);
}
