import { gameTeamId } from './teamIds';
import type { CsvRow, PlayerStatus, RosterEntry } from './types';

const STATUSES = new Map<string, PlayerStatus>([
  ['ACT', 'active'],
  ['INA', 'active'],
  ['RES', 'injured_reserve'],
  ['DEV', 'practice_squad'],
  ['EXE', 'inactive'],
]);

export function playerId(row: CsvRow): string {
  return row.gsis_id !== undefined && row.gsis_id !== '' ? row.gsis_id : `espn-${row.espn_id}`;
}

// The season file keeps each player's last row, so a player released in week 3 still shows
// week 3; only the team's latest week is its roster today.
export function currentRoster(rows: CsvRow[]): RosterEntry[] {
  const latestWeek = new Map<string, number>();
  for (const row of rows) {
    const team = row.team ?? '';
    latestWeek.set(team, Math.max(latestWeek.get(team) ?? 0, Number(row.week)));
  }

  return rows.flatMap((row) => {
    const status = STATUSES.get(row.status ?? '');
    if (status === undefined || Number(row.week) !== latestWeek.get(row.team ?? '')) return [];
    return [{ id: playerId(row), teamId: gameTeamId(row.team ?? ''), status, source: row }];
  });
}
