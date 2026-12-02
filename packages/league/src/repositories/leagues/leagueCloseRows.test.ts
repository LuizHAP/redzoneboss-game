import { createTestDatabase } from '@endzone/database/testing/testDatabase';
import type { Database } from '@endzone/database/types';
import { beforeEach, describe, expect, it } from 'vitest';

import { claimClose, finishClose } from './leagueCloseRows';
import { accountForTest } from '../../testing/accountForTest';
import { leagueForTest } from '../../testing/leagueForTest';

const OWNER = '5c1a0000-0000-4000-8000-0000000003a1';
const T0 = new Date('2026-12-01T12:00:00Z');
const after = (seconds: number) => new Date(T0.getTime() + seconds * 1000);

let db: Database;
let leagueId: string;

const claim = (now: Date) =>
  claimClose(db, { leagueId, week: 3, via: 'deadline', now, leaseSeconds: 120 });

beforeEach(async () => {
  db = await createTestDatabase();
  await accountForTest(db, OWNER);
  leagueId = (await leagueForTest(db, { ownerId: OWNER })).leagueId;
});

describe('claimClose', () => {
  it('is won once and a second claim inside the lease loses', async () => {
    expect((await claim(T0)).status).toBe('claimed');
    expect((await claim(after(30))).status).toBe('in_progress');
  });

  it('answers already_closed for a finished close', async () => {
    const first = await claim(T0);
    if (first.status !== 'claimed') throw new Error('expected a claim');
    await finishClose(db, first.close.id, T0);

    expect((await claim(after(500))).status).toBe('already_closed');
  });

  it('re-claims an expired unfinished lease for exactly one of two triggers', async () => {
    await claim(T0);

    const results = await Promise.all([claim(after(200)), claim(after(200))]);

    expect(results.filter((result) => result.status === 'claimed')).toHaveLength(1);
  });
});
