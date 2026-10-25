import type { ProspectRow, ProspectStatus } from './types';

export type ProspectFilter = 'all' | ProspectStatus;

/** The rows whose handle, name or link holds the search text and that have the status. */
export function filterProspects(
  rows: ProspectRow[],
  search: string,
  filter: ProspectFilter
): ProspectRow[] {
  const needle = search.trim().replace(/^@/, '').toLowerCase();
  return rows.filter(
    (row) =>
      (filter === 'all' || row.status === filter) &&
      [row.handle, row.name.toLowerCase(), row.ref ?? ''].some((text) => text.includes(needle))
  );
}
