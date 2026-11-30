import type { Database } from '@endzone/database/types';
import { ideaForTest, votesForTest } from '@endzone/league/testing/ideaForTest';
import { beforeEach, describe, expect, it } from 'vitest';

import { countPendingIdeas } from './countPendingIdeas';
import { listIdeas } from './listIdeas';

import { openServerTestDatabase } from '@game/server/testing/serverTestDatabase';

const ID_A = '00000000-0000-4000-8000-00000000000a';
const ID_B = '00000000-0000-4000-8000-00000000000b';

describe('listing the ideas for the admin', () => {
  let db: Database;

  beforeEach(async () => {
    db = await openServerTestDatabase({ seed: false });
  });

  it('lists only the filter, oldest first then by id', async () => {
    await ideaForTest(db, {
      moderation: 'pending',
      createdAt: '2026-11-02T10:00:00.000Z',
      id: ID_B,
    });
    await ideaForTest(db, {
      moderation: 'pending',
      createdAt: '2026-11-02T10:00:00.000Z',
      id: ID_A,
    });
    await ideaForTest(db, { moderation: 'pending', createdAt: '2026-11-01T10:00:00.000Z' });
    await ideaForTest(db, { moderation: 'approved' });
    await ideaForTest(db, { moderation: 'declined' });

    const { ideas } = await listIdeas(db, 'pending');

    expect(ideas.map((idea) => idea.moderation)).toEqual(['pending', 'pending', 'pending']);
    expect(ideas.slice(1).map((idea) => idea.id)).toEqual([ID_A, ID_B]);
    expect((await listIdeas(db, 'approved')).ideas).toHaveLength(1);
    expect((await listIdeas(db, 'declined')).ideas).toHaveLength(1);
  });

  it("shows every author's username, anonymous ones too, and no email", async () => {
    await ideaForTest(db, { moderation: 'pending', showUsername: false });
    await ideaForTest(db, { moderation: 'pending', showUsername: true });

    const result = await listIdeas(db, 'pending');
    const text = JSON.stringify(result);

    expect(result.ideas.every((idea) => idea.authorUsername.length > 0)).toBe(true);
    expect(result.ideas.map((idea) => idea.showUsername).sort()).toEqual([false, true]);
    expect(text).not.toContain('@');
    expect(text).not.toContain('email');
    expect(result.ideas.every((idea) => !('userId' in idea))).toBe(true);
  });

  it('counts the three states and gives votes only to approved ideas', async () => {
    const approved = await ideaForTest(db, { moderation: 'approved' });
    await votesForTest(db, approved.id, 2);
    const declined = await ideaForTest(db, { moderation: 'declined' });
    await votesForTest(db, declined.id, 1);
    await ideaForTest(db, { moderation: 'pending' });
    await ideaForTest(db, { moderation: 'pending' });

    expect((await listIdeas(db, 'pending')).counts).toEqual({
      pending: 2,
      approved: 1,
      declined: 1,
    });
    expect((await listIdeas(db, 'approved')).ideas[0]!.votes).toBe(2);
    expect((await listIdeas(db, 'declined')).ideas[0]!.votes).toBeNull();
    expect((await listIdeas(db, 'pending')).ideas[0]!.votes).toBeNull();
  });
});

describe('counting the pending ideas', () => {
  it('counts the ideas waiting for approval', async () => {
    const db = await openServerTestDatabase({ seed: false });
    await ideaForTest(db, { moderation: 'pending' });
    await ideaForTest(db, { moderation: 'approved' });
    await ideaForTest(db, { moderation: 'pending' });

    expect(await countPendingIdeas(db)).toBe(2);
  });
});
