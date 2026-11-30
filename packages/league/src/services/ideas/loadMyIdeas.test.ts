import { createTestDatabase } from '@endzone/database/testing/testDatabase';
import type { Database } from '@endzone/database/types';
import { beforeEach, describe, expect, it } from 'vitest';

import { loadMyIdeas } from './loadMyIdeas';
import { accountForTest } from '../../testing/accountForTest';
import { ideaForTest, votesForTest } from '../../testing/ideaForTest';

const ME = '5c1a0000-0000-4000-8000-000000000f51';
const NOW = new Date('2026-12-05T12:00:00.000Z');
const DAY = 24 * 60 * 60 * 1000;
const daysAgo = (days: number) => new Date(NOW.getTime() - days * DAY).toISOString();

describe('loading my ideas', () => {
  let db: Database;

  beforeEach(async () => {
    db = await createTestDatabase();
    await accountForTest(db, ME);
  });

  it('returns the three states newest first with reason, votes and status', async () => {
    const pending = await ideaForTest(db, {
      authorId: ME,
      moderation: 'pending',
      createdAt: daysAgo(1),
    });
    const declined = await ideaForTest(db, {
      authorId: ME,
      moderation: 'declined',
      declineReason: 'Duplicada',
      createdAt: daysAgo(2),
    });
    const approved = await ideaForTest(db, {
      authorId: ME,
      status: 'planned',
      createdAt: daysAgo(3),
    });
    await votesForTest(db, approved.id, 4);
    await votesForTest(db, declined.id, 2);

    const { ideas } = await loadMyIdeas(db, ME, NOW);

    expect(ideas.map((idea) => idea.id)).toEqual([pending.id, declined.id, approved.id]);
    expect(ideas[0]).toMatchObject({ moderation: 'pending', declineReason: null, votes: null });
    expect(ideas[1]).toMatchObject({
      moderation: 'declined',
      declineReason: 'Duplicada',
      votes: null,
    });
    expect(ideas[2]).toMatchObject({ moderation: 'approved', status: 'planned', votes: 4 });
  });

  it("leaves out another account's ideas, whatever their state", async () => {
    for (const moderation of ['pending', 'declined', 'approved'] as const) {
      await ideaForTest(db, { moderation });
    }

    expect(await loadMyIdeas(db, ME, NOW)).toEqual({
      ideas: [],
      quota: { used: 0, limit: 3, nextSlotAt: null },
    });
  });

  it('counts declined ideas in the quota', async () => {
    await ideaForTest(db, { authorId: ME, moderation: 'declined', createdAt: daysAgo(1) });
    await ideaForTest(db, { authorId: ME, createdAt: daysAgo(2) });

    expect((await loadMyIdeas(db, ME, NOW)).quota).toMatchObject({ used: 2, nextSlotAt: null });
  });
});
