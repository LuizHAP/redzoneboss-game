import { getTableColumns, getTableName } from 'drizzle-orm';
import type { PgTable } from 'drizzle-orm/pg-core';

import { formatSqlValue } from './formatSqlValue';

// The database fills these, and the time of the export must not end up in the migration.
const SKIPPED_COLUMNS = new Set(['createdAt', 'updatedAt']);

export function insertStatement(table: PgTable, rows: object[]): string {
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
