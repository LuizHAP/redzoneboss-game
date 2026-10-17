import { sql } from 'drizzle-orm';
import { check, type AnyPgColumn } from 'drizzle-orm/pg-core';

// drizzle-kit writes the check into the migration as DDL, where bound parameters are not allowed,
// so the values go in as quoted literals.
export function enumCheck(name: string, column: AnyPgColumn, values: readonly string[]) {
  const list = values.map((value) => `'${value.replaceAll("'", "''")}'`).join(', ');
  return check(name, sql`${column} IN (${sql.raw(list)})`);
}
