import type { ProspectRow, ProspectStatus } from './types';

/** The pipeline's stages the panel counts at the top. */
export const COUNTED_STATUSES = [
  'new',
  'dm_sent',
  'follow_up',
  'replied',
  'accepted',
] as const satisfies readonly ProspectStatus[];

export function prospectTotals(rows: ProspectRow[]): Record<ProspectStatus, number> {
  const totals: Record<ProspectStatus, number> = {
    new: 0,
    dm_sent: 0,
    follow_up: 0,
    replied: 0,
    accepted: 0,
    declined: 0,
    stalled: 0,
    qualified: 0,
    approved: 0,
    contacted: 0,
    do_not_contact: 0,
  };
  for (const row of rows) totals[row.status] += 1;
  return totals;
}
