import fs from 'node:fs';
import path from 'node:path';

import type { RosterSources } from './buildRealRosters';
import { readContracts } from './readContracts';
import { readCsvGz } from './readCsvGz';

export const SOURCE_FILES = [
  'roster_2026.csv.gz',
  'depth_charts_2026.csv.gz',
  'historical_contracts.parquet',
  'snap_counts_2025.csv.gz',
  'snap_counts_2026.csv.gz',
  'stats_player_reg_2025.csv.gz',
  'stats_player_reg_2026.csv.gz',
] as const;

export function checkSourceFolder(folder: string): void {
  for (const name of SOURCE_FILES) {
    if (!fs.existsSync(path.join(folder, name))) throw new Error(`Missing file: ${name}`);
  }
}

export async function readSources(folder: string): Promise<RosterSources> {
  checkSourceFolder(folder);
  const csv = (name: (typeof SOURCE_FILES)[number]) =>
    readCsvGz(fs.readFileSync(path.join(folder, name)));
  return {
    roster: csv('roster_2026.csv.gz'),
    depthCharts: csv('depth_charts_2026.csv.gz'),
    contracts: await readContracts(path.join(folder, 'historical_contracts.parquet')),
    snaps: { current: csv('snap_counts_2026.csv.gz'), previous: csv('snap_counts_2025.csv.gz') },
    stats: {
      current: csv('stats_player_reg_2026.csv.gz'),
      previous: csv('stats_player_reg_2025.csv.gz'),
    },
  };
}
