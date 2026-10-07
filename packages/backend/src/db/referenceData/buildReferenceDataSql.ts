import { getTableColumns, getTableName } from 'drizzle-orm';
import type { PgTable } from 'drizzle-orm/pg-core';

import { formatSqlValue } from './formatSqlValue';

import { players, stadiums, teams } from '@/db/schema/schema';
import { generateAllPlayers } from '@/db/seeds/data/players';
import { stadiumsData } from '@/db/seeds/data/stadiums';
import { teamsData } from '@/db/seeds/data/teams';
import { createRandomGenerator } from '@/simulation/randomGenerator';

// The roster generators draw from Math.random. Running them on this seed is what makes every
// export of the same code produce the same players.
export const REFERENCE_DATA_SEED = 20261007;

// The database fills these, and the time of the export must not end up in the migration.
const SKIPPED_COLUMNS = new Set(['createdAt', 'updatedAt']);

function insertStatement(table: PgTable, rows: object[]): string {
  const records = rows as Record<string, unknown>[];
  const columns = Object.entries(getTableColumns(table)).filter(
    ([key]) => !SKIPPED_COLUMNS.has(key) && records.some((row) => key in row)
  );
  const header = columns.map(([, column]) => `"${column.name}"`).join(', ');
  const values = records
    .map((row) => `  (${columns.map(([key]) => formatSqlValue(row[key])).join(', ')})`)
    .join(',\n');
  return `INSERT INTO "${getTableName(table)}" (${header}) VALUES\n${values}\nON CONFLICT DO NOTHING;`;
}

function generatePlayersFromSeed(): object[] {
  const rng = createRandomGenerator(REFERENCE_DATA_SEED);
  const original = Math.random;
  Math.random = () => rng.next();
  try {
    return generateAllPlayers();
  } finally {
    Math.random = original;
  }
}

export function buildReferenceDataSql(): string {
  const statements = [
    insertStatement(stadiums, stadiumsData),
    insertStatement(teams, teamsData),
    insertStatement(players, generatePlayersFromSeed()),
  ];
  return `${statements.join('\n--> statement-breakpoint\n')}\n`;
}
