#!/usr/bin/env tsx
/**
 * Measures the rows and space an account and a career take, on an in-memory database built
 * from supabase/migrations. Never touches the local stack.
 *
 * Usage: yarn db:career-footprint
 */
import { readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

import { teams } from '@endzone/database/schema/teams';
import type { Database } from '@endzone/database/types';
import { startCareer } from '@endzone/league/services/career/startCareer';
import { asc, sql } from 'drizzle-orm';

import { footprintPerUnit, footprintTable } from './careerFootprint';
import type { TableSnapshot } from './types';

import { initTestDatabase } from '@/tests/testDatabase';

const ACCOUNTS = 20;
const MIGRATIONS = fileURLToPath(new URL('../../../../../supabase/migrations', import.meta.url));

async function snapshot(db: Database): Promise<TableSnapshot[]> {
  await db.execute(sql`vacuum`);
  const result = (await db.execute(
    sql`select table_name from information_schema.tables
        where table_schema = 'public' and table_type = 'BASE TABLE' order by table_name`
  )) as unknown as { rows: { table_name: string }[] };
  const snapshots: TableSnapshot[] = [];
  for (const { table_name: table } of result.rows) {
    const sized = (await db.execute(
      sql`select count(*)::int as rows, pg_total_relation_size(${`public.${table}`}::regclass)::bigint as bytes
          from ${sql.identifier(table)}`
    )) as unknown as { rows: { rows: number; bytes: string | number }[] };
    const row = sized.rows[0]!;
    snapshots.push({ table, rows: row.rows, bytes: Number(row.bytes) });
  }
  return snapshots;
}

function userId(n: number): string {
  return `f00d0000-0000-4000-8000-${n.toString().padStart(12, '0')}`;
}

const db = await initTestDatabase();
const empty = await snapshot(db);
for (let n = 1; n <= ACCOUNTS; n++) {
  await db.execute(
    sql`insert into auth.users (id, email) values (${userId(n)}, ${`footprint-${n}@example.test`})`
  );
}
const withAccounts = await snapshot(db);
const teamIds = await db.select({ id: teams.id }).from(teams).orderBy(asc(teams.id));
for (let n = 1; n <= ACCOUNTS; n++) {
  await startCareer(db, userId(n), teamIds[(n - 1) % teamIds.length]!.id);
}
const withCareers = await snapshot(db);

const migrations = readdirSync(MIGRATIONS).filter((name) => name.endsWith('.sql')).length;

console.log(
  `Measured on ${new Date().toISOString().slice(0, 10)}, ${ACCOUNTS} accounts and careers.`
);
console.log(`Migrations applied: ${migrations}.\n`);
console.log(
  footprintTable('Per account (public schema)', footprintPerUnit(empty, withAccounts, ACCOUNTS))
);
console.log('');
console.log(footprintTable('Per career', footprintPerUnit(withAccounts, withCareers, ACCOUNTS)));

// The in-memory database keeps the event loop open after the last query.
process.exit(0);
