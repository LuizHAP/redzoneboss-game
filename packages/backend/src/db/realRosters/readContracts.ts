import { asyncBufferFromFile, parquetReadObjects } from 'hyparquet';

import type { ContractRecord } from './types';

const COLUMNS = [
  'gsis_id',
  'is_active',
  'year_signed',
  'years',
  'apy',
  'apy_cap_pct',
  'season_history',
];

interface SeasonCap {
  year?: unknown;
  cap_number?: unknown;
}

function toNumber(value: unknown): number {
  return typeof value === 'bigint' ? Number(value) : Number(value ?? 0);
}

function toRecord(row: Record<string, unknown>): ContractRecord | null {
  if (typeof row.gsis_id !== 'string' || row.gsis_id === '') return null;
  const history = Array.isArray(row.season_history) ? (row.season_history as SeasonCap[]) : [];
  return {
    gsisId: row.gsis_id,
    isActive: row.is_active === true,
    yearSigned: toNumber(row.year_signed),
    years: toNumber(row.years),
    apy: toNumber(row.apy),
    apyCapPct: toNumber(row.apy_cap_pct),
    capNumbers: new Map(
      history
        .filter((season) => season.cap_number !== null && season.cap_number !== undefined)
        .map((season) => [toNumber(season.year), toNumber(season.cap_number)])
    ),
  };
}

export function currentContracts(rows: Record<string, unknown>[]): Map<string, ContractRecord> {
  const latest = new Map<string, ContractRecord>();
  for (const record of rows.map(toRecord)) {
    if (record === null || !record.isActive) continue;
    const known = latest.get(record.gsisId);
    if (known === undefined || record.yearSigned > known.yearSigned) {
      latest.set(record.gsisId, record);
    }
  }
  return latest;
}

export async function readContracts(path: string): Promise<Map<string, ContractRecord>> {
  const file = await asyncBufferFromFile(path);
  const rows = (await parquetReadObjects({ file, columns: COLUMNS })) as Record<string, unknown>[];
  return currentContracts(rows);
}
