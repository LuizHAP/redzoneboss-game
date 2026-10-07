import { count, sql } from 'drizzle-orm';
import { describe, expect, it } from 'vitest';

import { buildReferenceDataSql } from './buildReferenceDataSql';
import { formatSqlValue } from './formatSqlValue';

import { players, stadiums, teams } from '@/db/schema/schema';
import { initTestDatabase } from '@/tests/testDatabase';

describe('buildReferenceDataSql', () => {
  it('builds the same SQL every time, so every environment gets the same roster', () => {
    expect(buildReferenceDataSql()).toBe(buildReferenceDataSql());
  });

  it('leaves Math.random as it found it', () => {
    const original = Math.random;

    buildReferenceDataSql();

    expect(Math.random).toBe(original);
  });

  it('loads 32 stadiums, 32 teams and 1,792 players into the schema', async () => {
    const db = await initTestDatabase({ seed: false });

    for (const statement of buildReferenceDataSql().split('--> statement-breakpoint')) {
      await db.execute(sql.raw(statement));
    }

    const rows = async (table: typeof stadiums | typeof teams | typeof players) =>
      (await db.select({ rows: count() }).from(table))[0]!.rows;
    expect(await rows(stadiums)).toBe(32);
    expect(await rows(teams)).toBe(32);
    expect(await rows(players)).toBe(1792);
  });
});

describe('formatSqlValue', () => {
  it.each([
    ["O'Neil", "'O''Neil'"],
    [null, 'NULL'],
    [undefined, 'DEFAULT'],
    [true, 'TRUE'],
    [false, 'FALSE'],
    [47234567.5, '47234567.5'],
  ])('writes %j as %s', (value, expected) => {
    expect(formatSqlValue(value)).toBe(expected);
  });

  it('refuses a value that is not a finite number', () => {
    expect(() => formatSqlValue(Number.NaN)).toThrow();
  });
});
