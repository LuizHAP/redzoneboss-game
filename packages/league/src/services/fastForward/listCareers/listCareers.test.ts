import { admins } from '@endzone/database/schema/admins';
import { careers } from '@endzone/database/schema/careers';
import { createTestDatabase } from '@endzone/database/testing/testDatabase';
import type { Database } from '@endzone/database/types';
import { eq } from 'drizzle-orm';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { listCareers, readAdminCareer } from './listCareers';
import { accountForTest } from '../../../testing/accountForTest';
import { startCareer } from '../../career/startCareer';
import { takeMark } from '../fastForwardMark/fastForwardMark';

const ADMIN_OWNER = '5c1a0000-0000-4000-8000-0000000000e1';
const PLAYER_OWNER = '5c1a0000-0000-4000-8000-0000000000e2';
const NOW = new Date('2026-10-27T12:00:00.000Z');

let db: Database;

beforeEach(async () => {
  db = await createTestDatabase();
  vi.spyOn(console, 'log').mockImplementation(() => {});
  await accountForTest(db, ADMIN_OWNER);
  await accountForTest(db, PLAYER_OWNER);
  await db.insert(admins).values({ userId: ADMIN_OWNER });
});

describe('the careers an admin can fast-forward', () => {
  it('lists every active career with its owner, team, season and whether it is held', async () => {
    const own = await startCareer(db, ADMIN_OWNER, 'team-kc');
    const theirs = await startCareer(db, PLAYER_OWNER, 'team-buf');
    await takeMark(
      db,
      theirs.id,
      {
        adminUserId: ADMIN_OWNER,
        target: { kind: 'superBowl' },
        fromYear: 2026,
        fromWeek: 1,
        startedAt: NOW.toISOString(),
        touchedAt: NOW.toISOString(),
      },
      NOW
    );

    const listed = await listCareers(db, NOW);

    expect(listed).toHaveLength(2);
    const byId = new Map(listed.map((career) => [career.careerId, career]));
    expect(byId.get(own.id)).toMatchObject({
      ownerIsAdmin: true,
      teamId: 'team-kc',
      teamName: 'Kansas City Chiefs',
      position: { year: 2026, week: 1, stage: 'regular' },
      held: false,
    });
    expect(byId.get(theirs.id)).toMatchObject({ ownerIsAdmin: false, held: true });
  });

  it('leaves out ended careers', async () => {
    const ended = await startCareer(db, PLAYER_OWNER, 'team-buf');
    await db.update(careers).set({ status: 'ended' }).where(eq(careers.id, ended.id));

    expect(await listCareers(db, NOW)).toEqual([]);
    expect(await readAdminCareer(db, ended.id, NOW)).toBeNull();
  });
});
