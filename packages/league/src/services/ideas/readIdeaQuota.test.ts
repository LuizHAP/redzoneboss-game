import { createTestDatabase } from '@endzone/database/testing/testDatabase';
import type { Database } from '@endzone/database/types';
import { beforeEach, describe, expect, it } from 'vitest';

import { readIdeaQuota } from './readIdeaQuota';
import { accountForTest } from '../../testing/accountForTest';
import { ideaForTest } from '../../testing/ideaForTest';

const AUTHOR = '5c1a0000-0000-4000-8000-000000000f41';
const NOW = new Date('2026-12-05T12:00:00.000Z');
const DAY = 24 * 60 * 60 * 1000;
const daysAgo = (days: number) => new Date(NOW.getTime() - days * DAY).toISOString();

describe('reading the idea quota', () => {
  let db: Database;

  beforeEach(async () => {
    db = await createTestDatabase();
    await accountForTest(db, AUTHOR);
  });

  it('has a free slot with no ideas', async () => {
    expect(await readIdeaQuota(db, AUTHOR, NOW)).toEqual({ used: 0, limit: 3, nextSlotAt: null });
  });

  it('counts two ideas and still has a slot', async () => {
    await ideaForTest(db, { authorId: AUTHOR, createdAt: daysAgo(1) });
    await ideaForTest(db, { authorId: AUTHOR, createdAt: daysAgo(2) });

    expect(await readIdeaQuota(db, AUTHOR, NOW)).toEqual({ used: 2, limit: 3, nextSlotAt: null });
  });

  it('opens the next slot 7 days after the oldest of three, declined ones counted', async () => {
    await ideaForTest(db, { authorId: AUTHOR, createdAt: daysAgo(4), moderation: 'declined' });
    await ideaForTest(db, { authorId: AUTHOR, createdAt: daysAgo(2) });
    await ideaForTest(db, { authorId: AUTHOR, createdAt: daysAgo(1) });

    expect(await readIdeaQuota(db, AUTHOR, NOW)).toEqual({
      used: 3,
      limit: 3,
      nextSlotAt: new Date(NOW.getTime() + 3 * DAY).toISOString(),
    });
  });

  it('leaves out an idea older than the window', async () => {
    await ideaForTest(db, { authorId: AUTHOR, createdAt: daysAgo(8) });

    expect(await readIdeaQuota(db, AUTHOR, NOW)).toMatchObject({ used: 0 });
  });
});
