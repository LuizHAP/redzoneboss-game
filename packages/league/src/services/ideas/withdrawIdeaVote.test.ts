import { ideaVotes } from '@endzone/database/schema/ideas';
import { createTestDatabase } from '@endzone/database/testing/testDatabase';
import type { Database } from '@endzone/database/types';
import { beforeEach, describe, expect, it } from 'vitest';

import { castIdeaVote } from './castIdeaVote';
import { withdrawIdeaVote } from './withdrawIdeaVote';
import { accountForTest } from '../../testing/accountForTest';
import { ideaForTest, votesForTest } from '../../testing/ideaForTest';

const VOTER = '5c1a0000-0000-4000-8000-000000000f21';
const OTHER = '5c1a0000-0000-4000-8000-000000000f22';

describe('withdrawing an idea vote', () => {
  let db: Database;
  const rows = async () => (await db.select().from(ideaVotes)).length;

  beforeEach(async () => {
    db = await createTestDatabase();
    await accountForTest(db, VOTER);
    await accountForTest(db, OTHER);
  });

  it('removes the row and lowers the count by one', async () => {
    const idea = await ideaForTest(db);
    await votesForTest(db, idea.id, 2);
    await castIdeaVote(db, { ideaId: idea.id, userId: VOTER });

    expect(await withdrawIdeaVote(db, { ideaId: idea.id, userId: VOTER })).toEqual({
      status: 'changed',
      voted: false,
      votes: 2,
      ideaStatus: 'voting',
    });
  });

  it('is unchanged the second time and never goes below zero', async () => {
    const idea = await ideaForTest(db);
    await castIdeaVote(db, { ideaId: idea.id, userId: VOTER });
    await withdrawIdeaVote(db, { ideaId: idea.id, userId: VOTER });

    expect(await withdrawIdeaVote(db, { ideaId: idea.id, userId: VOTER })).toMatchObject({
      status: 'unchanged',
      voted: false,
      votes: 0,
    });
  });

  it("changes nothing for another account's vote", async () => {
    const idea = await ideaForTest(db);
    await castIdeaVote(db, { ideaId: idea.id, userId: OTHER });

    expect(await withdrawIdeaVote(db, { ideaId: idea.id, userId: VOTER })).toMatchObject({
      status: 'unchanged',
      votes: 1,
    });
    expect(await rows()).toBe(1);
  });

  it.each([
    ['done', { status: 'done' as const }],
    ['declined', { moderation: 'declined' as const }],
  ])('is unavailable on a %s idea and leaves the row', async (_name, fields) => {
    const idea = await ideaForTest(db, fields);
    await db.insert(ideaVotes).values({ ideaId: idea.id, userId: VOTER });

    expect(await withdrawIdeaVote(db, { ideaId: idea.id, userId: VOTER })).toEqual({
      status: 'unavailable',
    });
    expect(await rows()).toBe(1);
  });

  it('is unavailable for an unknown idea', async () => {
    expect(
      await withdrawIdeaVote(db, { ideaId: '00000000-0000-4000-8000-000000000000', userId: VOTER })
    ).toEqual({ status: 'unavailable' });
  });

  it('ends with one row after vote, undo, vote', async () => {
    const idea = await ideaForTest(db);
    await castIdeaVote(db, { ideaId: idea.id, userId: VOTER });
    await withdrawIdeaVote(db, { ideaId: idea.id, userId: VOTER });
    await castIdeaVote(db, { ideaId: idea.id, userId: VOTER });

    expect(await rows()).toBe(1);
  });
});
