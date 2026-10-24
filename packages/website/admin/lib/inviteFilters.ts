import type { InviteRow } from './types';

export type InviteFilter = 'all' | 'noAccount' | 'notPlaying' | 'playing';

export const INVITE_FILTERS: { id: InviteFilter; label: string }[] = [
  { id: 'all', label: 'Todos' },
  { id: 'noAccount', label: 'Sem conta' },
  { id: 'notPlaying', label: 'Sem jogar' },
  { id: 'playing', label: 'Jogando' },
];

const MATCHES: Record<InviteFilter, (row: InviteRow) => boolean> = {
  all: () => true,
  noAccount: (row) => !row.hasAccount,
  notPlaying: (row) => row.hasAccount && row.gamesPlayed === 0,
  playing: (row) => row.gamesPlayed > 0,
};

/** The rows whose email holds the search text and that pass the filter. */
export function filterInvites(
  rows: InviteRow[],
  search: string,
  filter: InviteFilter
): InviteRow[] {
  const needle = search.trim().toLowerCase();
  return rows.filter((row) => row.email.includes(needle) && MATCHES[filter](row));
}
