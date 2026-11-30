import { ideaVotes } from '@endzone/database/schema/ideas';
import { createTestDatabase } from '@endzone/database/testing/testDatabase';
import type { Database } from '@endzone/database/types';
import { sql } from 'drizzle-orm';
import { beforeEach, describe, expect, it } from 'vitest';

import { castIdeaVote } from './castIdeaVote';
import { accountForTest } from '../../testing/accountForTest';
import { ideaForTest, votesForTest } from '../../testing/ideaForTest';

const VOTER = '5c1a0000-0000-4000-8000-000000000f11';
const OTHER = '5c1a0000-0000-4000-8000-000000000f12';

describe('casting an idea vote', () => {
  let db: Database;
  const rows = async () => (await db.select().from(ideaVotes)).length;

  beforeEach(async () => {
    db = await createTestDatabase();
    await accountForTest(db, VOTER);
    await accountForTest(db, OTHER);
  });

  it('adds a vote on an approved idea and counts it', async () => {
    const idea = await ideaForTest(db);
    await votesForTest(db, idea.id, 2);

    expect(await castIdeaVote(db, { ideaId: idea.id, userId: VOTER })).toEqual({
      status: 'changed',
      voted: true,
      votes: 3,
      ideaStatus: 'voting',
    });
  });

  it('is unchanged when the same vote comes again', async () => {
    const idea = await ideaForTest(db);
    await castIdeaVote(db, { ideaId: idea.id, userId: VOTER });

    expect(await castIdeaVote(db, { ideaId: idea.id, userId: VOTER })).toMatchObject({
      status: 'unchanged',
      voted: true,
      votes: 1,
    });
  });

  it('leaves one row for 100 simultaneous votes of one account', async () => {
    const idea = await ideaForTest(db);

    const answers = await Promise.all(
      Array.from({ length: 100 }, () => castIdeaVote(db, { ideaId: idea.id, userId: VOTER }))
    );

    expect(await rows()).toBe(1);
    expect(answers.filter((answer) => answer.status === 'changed')).toHaveLength(1);
    expect(answers.at(-1)).toMatchObject({ votes: 1 });
  });

  it('counts the votes of two accounts', async () => {
    const idea = await ideaForTest(db);
    await castIdeaVote(db, { ideaId: idea.id, userId: VOTER });

    expect(await castIdeaVote(db, { ideaId: idea.id, userId: OTHER })).toMatchObject({ votes: 2 });
  });

  it('keeps the planned status in the answer', async () => {
    const idea = await ideaForTest(db, { status: 'planned' });

    expect(await castIdeaVote(db, { ideaId: idea.id, userId: VOTER })).toMatchObject({
      ideaStatus: 'planned',
    });
  });

  it.each([
    ['pending', { moderation: 'pending' as const }],
    ['declined', { moderation: 'declined' as const }],
    ['done', { status: 'done' as const }],
  ])('refuses a vote on a %s idea and stores nothing', async (_name, fields) => {
    const idea = await ideaForTest(db, fields);

    expect(await castIdeaVote(db, { ideaId: idea.id, userId: VOTER })).toEqual({
      status: 'unavailable',
    });
    expect(await rows()).toBe(0);
  });

  it('refuses an unknown idea', async () => {
    expect(
      await castIdeaVote(db, { ideaId: '00000000-0000-4000-8000-000000000000', userId: VOTER })
    ).toEqual({ status: 'unavailable' });
  });

  it('never stores a vote on an idea declined at the same moment', async () => {
    const idea = await ideaForTest(db);

    const [answer] = await Promise.all([
      castIdeaVote(db, { ideaId: idea.id, userId: VOTER }),
      db.execute(
        sql`update ideas set moderation = 'declined', decline_reason = 'x' where id = ${idea.id}`
      ),
    ]);

    const stored = await rows();
    expect(answer.status === 'changed' ? stored === 1 : stored === 0).toBe(true);
  });
});
