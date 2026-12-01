import { admins } from '@endzone/database/schema/admins';
import { careers } from '@endzone/database/schema/careers';
import type { Database } from '@endzone/database/types';
import { and, count, eq, gt, min, notInArray, sql } from 'drizzle-orm';

import type { CareerLimitHit, CareerLimitScope } from './types';

export const CAREER_START_LIMITS = {
  account: { careers: 5, windowHours: 24 },
  game: { careers: 200, windowHours: 1 },
} as const;

const HOUR_MS = 60 * 60 * 1000;
// Any fixed number shared by every limited pick: the transaction-scoped lock makes picks on other
// server instances wait here, so two of them cannot both pass at 199 careers.
const CAREER_START_LOCK = 1310;

function windowStart(now: Date, windowHours: number): string {
  return new Date(now.getTime() - windowHours * HOUR_MS).toISOString();
}

async function countStarts(
  db: Database,
  scope: CareerLimitScope,
  userId: string,
  now: Date
): Promise<CareerLimitHit | null> {
  const limit = CAREER_START_LIMITS[scope];
  const owner =
    scope === 'account'
      ? eq(careers.userId, userId)
      : notInArray(careers.userId, db.select({ userId: admins.userId }).from(admins));
  const [row] = await db
    .select({ total: count(), oldest: min(careers.startedAt) })
    .from(careers)
    .where(and(owner, gt(careers.startedAt, windowStart(now, limit.windowHours))));
  if (row === undefined || row.total < limit.careers || row.oldest === null) return null;
  return {
    scope,
    retryAt: new Date(new Date(row.oldest).getTime() + limit.windowHours * HOUR_MS),
  };
}

export async function findCareerStartLimit(
  db: Database,
  userId: string,
  now: Date
): Promise<CareerLimitHit | null> {
  await db.execute(sql`select pg_advisory_xact_lock(${CAREER_START_LOCK})`);
  return (
    (await countStarts(db, 'account', userId, now)) ?? (await countStarts(db, 'game', userId, now))
  );
}
