import type { CsvRow } from './types';

export interface SnapShare {
  offense: number;
  defense: number;
  specialTeams: number;
}

export function nameKey(name: string | undefined, team: string | undefined): string {
  return `${(name ?? '').toLowerCase().replace(/[^a-z]/g, '')}|${team ?? ''}`;
}

// Rookies often have no PFR id yet, so their snaps are also found by name and team.
export function snapShares(rows: CsvRow[]): Map<string, SnapShare> {
  const totals = new Map<string, { offense: number; defense: number; st: number; games: number }>();
  for (const row of rows) {
    for (const key of [row.pfr_player_id ?? '', nameKey(row.player, row.team)]) {
      if (key === '' || key.startsWith('|')) continue;
      const total = totals.get(key) ?? { offense: 0, defense: 0, st: 0, games: 0 };
      total.offense += Number(row.offense_pct) || 0;
      total.defense += Number(row.defense_pct) || 0;
      total.st += Number(row.st_pct) || 0;
      total.games += 1;
      totals.set(key, total);
    }
  }
  return new Map(
    [...totals].map(([key, total]) => [
      key,
      {
        offense: total.offense / total.games,
        defense: total.defense / total.games,
        specialTeams: total.st / total.games,
      },
    ])
  );
}

export function statsById(rows: CsvRow[]): Map<string, CsvRow> {
  return new Map(
    rows.filter((row) => Number(row.games) > 0).map((row) => [row.player_id ?? '', row])
  );
}

export function blendSeasons(current?: number, previous?: number): number | undefined {
  if (current !== undefined && previous !== undefined) return 0.6 * current + 0.4 * previous;
  return current ?? previous;
}

export function percentiles(values: Map<string, number>): Map<string, number> {
  const sorted = [...values].sort(([, a], [, b]) => a - b);
  const result = new Map<string, number>();
  let start = 0;
  while (start < sorted.length) {
    let end = start;
    while (end + 1 < sorted.length && sorted[end + 1]![1] === sorted[start]![1]) end++;
    const rank = sorted.length === 1 ? 1 : (start + end) / 2 / (sorted.length - 1);
    for (let i = start; i <= end; i++) result.set(sorted[i]![0], rank);
    start = end + 1;
  }
  return result;
}
