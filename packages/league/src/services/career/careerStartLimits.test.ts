import { admins } from '@endzone/database/schema/admins';
import { careers } from '@endzone/database/schema/careers';
import { QueryCounter } from '@endzone/database/testing/queryCounter';
import { createTestDatabase } from '@endzone/database/testing/testDatabase';
import type { Database } from '@endzone/database/types';
import { beforeEach, describe, expect, it } from 'vitest';

import { findCareerStartLimit } from './careerStartLimits';
import { accountForTest } from '../../testing/accountForTest';

const USER = '5c1a0000-0000-4000-8000-000000000031';
const OTHER = '5c1a0000-0000-4000-8000-000000000032';
const ADMIN = '5c1a0000-0000-4000-8000-000000000033';
const NOW = new Date('2026-11-28T12:00:00Z');
const HOUR = 60 * 60 * 1000;

let db: Database;
let seeded = 0;

beforeEach(async () => {
  db = await createTestDatabase();
  for (const id of [USER, OTHER, ADMIN]) await accountForTest(db, id);
  await db.insert(admins).values({ userId: ADMIN });
});

async function seedCareers(userId: string, startedAt: Date[]): Promise<void> {
  if (startedAt.length === 0) return;
  await db.insert(careers).values(
    startedAt.map((at) => ({
      id: `career-limit-${++seeded}`,
      userId,
      teamId: 'team-cin',
      status: 'ended' as const,
      startedAt: at.toISOString(),
      endedAt: at.toISOString(),
    }))
  );
}

function ago(ms: number): Date {
  return new Date(NOW.getTime() - ms);
}

function times(count: number, from: number, step: number): Date[] {
  return Array.from({ length: count }, (_, i) => ago(from - i * step));
}

describe('findCareerStartLimit', () => {
  it('lets an account with 4 careers in the last 24 hours start another', async () => {
    await seedCareers(USER, times(4, 20 * HOUR, HOUR));

    expect(await findCareerStartLimit(db, USER, NOW)).toBeNull();
  });

  it('refuses the 6th career of the day, until the oldest counted start leaves the window', async () => {
    const starts = times(5, 20 * HOUR, HOUR);
    await seedCareers(USER, starts);

    expect(await findCareerStartLimit(db, USER, NOW)).toEqual({
      scope: 'account',
      retryAt: new Date(starts[0]!.getTime() + 24 * HOUR),
    });
  });

  it('does not count a career started 25 hours ago', async () => {
    await seedCareers(USER, [ago(25 * HOUR), ...times(4, 10 * HOUR, HOUR)]);

    expect(await findCareerStartLimit(db, USER, NOW)).toBeNull();
  });

  it('refuses any account once 200 careers started in the last hour', async () => {
    const starts = times(200, 50 * 60 * 1000, 10 * 1000);
    await seedCareers(OTHER, starts);

    expect(await findCareerStartLimit(db, USER, NOW)).toEqual({
      scope: 'game',
      retryAt: new Date(starts[0]!.getTime() + HOUR),
    });
  });

  it('does not count careers started 61 minutes ago toward the game-wide limit', async () => {
    await seedCareers(OTHER, [...times(10, 61 * 60 * 1000, 0), ...times(190, 30 * 60 * 1000, 0)]);

    expect(await findCareerStartLimit(db, USER, NOW)).toBeNull();
  });

  it("does not count admins' careers toward the game-wide limit", async () => {
    await seedCareers(ADMIN, times(10, 30 * 60 * 1000, 0));
    await seedCareers(OTHER, times(190, 30 * 60 * 1000, 0));

    expect(await findCareerStartLimit(db, USER, NOW)).toBeNull();
  });

  // PGlite holds one connection, so two picks cannot race here; the order of the statements shows
  // that every count waits for the lock that serialises limited picks across server instances.
  it('takes the game-wide lock before it counts any career', async () => {
    const queries = new QueryCounter();
    const logged = await createTestDatabase({ logger: queries });
    await accountForTest(logged, USER);
    queries.reset();

    await logged.transaction((tx) => findCareerStartLimit(tx, USER, NOW));

    const lock = queries.statements.findIndex((query) => /pg_advisory_xact_lock/.test(query));
    const firstCount = queries.statements.findIndex((query) => /from "careers"/.test(query));
    expect(lock).toBeGreaterThanOrEqual(0);
    expect(lock).toBeLessThan(firstCount);
  });
});
