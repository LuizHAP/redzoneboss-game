import { ideas } from '@endzone/database/schema/ideas';
import { createTestDatabase } from '@endzone/database/testing/testDatabase';
import type { Database } from '@endzone/database/types';
import { eq } from 'drizzle-orm';
import { beforeEach, describe, expect, it } from 'vitest';

import { castIdeaVote } from './castIdeaVote';
import { loadIdeasBoard } from './loadIdeasBoard';
import { submitIdea } from './submitIdea';
import { accountForTest } from '../../testing/accountForTest';
import { ideaForTest } from '../../testing/ideaForTest';

const AUTHOR = '5c1a0000-0000-4000-8000-000000000f31';
const OTHER = '5c1a0000-0000-4000-8000-000000000f32';
const NOW = new Date('2026-12-05T12:00:00.000Z');
const DAY = 24 * 60 * 60 * 1000;
const IDEA = {
  title: '  Playbook próprio ',
  description: ' Montar e salvar jogadas ofensivas.  ',
  showUsername: false,
};

describe('submitting an idea', () => {
  let db: Database;
  const stored = (userId = AUTHOR) => db.select().from(ideas).where(eq(ideas.userId, userId));
  const daysAgo = (days: number, extraSeconds = 0) =>
    new Date(NOW.getTime() - days * DAY - extraSeconds * 1000).toISOString();

  beforeEach(async () => {
    db = await createTestDatabase();
    await accountForTest(db, AUTHOR);
    await accountForTest(db, OTHER);
  });

  it('stores a pending idea in voting with the trimmed text and the chosen name', async () => {
    const result = await submitIdea(db, { userId: AUTHOR, ...IDEA, showUsername: true }, NOW);

    expect(result).toEqual({ status: 'stored', ideasThisWeek: 1 });
    expect(await stored()).toEqual([
      expect.objectContaining({
        moderation: 'pending',
        status: 'voting',
        showUsername: true,
        title: 'Playbook próprio',
        description: 'Montar e salvar jogadas ofensivas.',
      }),
    ]);
  });

  it('keeps the idea off the board and refuses votes on it until it is approved', async () => {
    await submitIdea(db, { userId: AUTHOR, ...IDEA }, NOW);
    const [row] = await stored();

    expect(await loadIdeasBoard(db, OTHER)).toEqual([]);
    expect(await castIdeaVote(db, { ideaId: row!.id, userId: OTHER })).toEqual({
      status: 'unavailable',
    });
  });

  it('stores the third idea of a week and refuses the fourth, storing nothing', async () => {
    const first = daysAgo(3);
    await ideaForTest(db, { authorId: AUTHOR, createdAt: first, moderation: 'pending' });
    await ideaForTest(db, { authorId: AUTHOR, createdAt: daysAgo(2), moderation: 'pending' });

    expect(await submitIdea(db, { userId: AUTHOR, ...IDEA }, NOW)).toEqual({
      status: 'stored',
      ideasThisWeek: 3,
    });
    const refused = await submitIdea(db, { userId: AUTHOR, ...IDEA }, NOW);

    expect(refused).toEqual({
      status: 'refused',
      reason: 'limit_reached',
      nextSlotAt: new Date(new Date(first).getTime() + 7 * DAY).toISOString(),
    });
    expect(await stored()).toHaveLength(3);
  });

  it('counts declined and approved ideas toward the three', async () => {
    await ideaForTest(db, { authorId: AUTHOR, createdAt: daysAgo(1), moderation: 'declined' });
    await ideaForTest(db, { authorId: AUTHOR, createdAt: daysAgo(2), moderation: 'approved' });
    await ideaForTest(db, { authorId: AUTHOR, createdAt: daysAgo(3), moderation: 'approved' });

    expect(await submitIdea(db, { userId: AUTHOR, ...IDEA }, NOW)).toMatchObject({
      status: 'refused',
    });
  });

  it('does not count an idea 7 days and 1 second old', async () => {
    await ideaForTest(db, { authorId: AUTHOR, createdAt: daysAgo(7, 1) });
    await ideaForTest(db, { authorId: AUTHOR, createdAt: daysAgo(2) });
    await ideaForTest(db, { authorId: AUTHOR, createdAt: daysAgo(1) });

    expect(await submitIdea(db, { userId: AUTHOR, ...IDEA }, NOW)).toEqual({
      status: 'stored',
      ideasThisWeek: 3,
    });
  });

  it('stores exactly one of two simultaneous submits at the third slot', async () => {
    await ideaForTest(db, { authorId: AUTHOR, createdAt: daysAgo(2) });
    await ideaForTest(db, { authorId: AUTHOR, createdAt: daysAgo(1) });

    const answers = await Promise.all([
      submitIdea(db, { userId: AUTHOR, ...IDEA }, NOW),
      submitIdea(db, { userId: AUTHOR, ...IDEA }, NOW),
    ]);

    expect(answers.map((answer) => answer.status).sort()).toEqual(['refused', 'stored']);
    expect(await stored()).toHaveLength(3);
  });

  it('leaves another account unaffected', async () => {
    for (const days of [1, 2, 3]) {
      await ideaForTest(db, { authorId: AUTHOR, createdAt: daysAgo(days) });
    }

    expect(await submitIdea(db, { userId: OTHER, ...IDEA }, NOW)).toEqual({
      status: 'stored',
      ideasThisWeek: 1,
    });
  });

  it('is refused by the database for a 2-character title and a 501-character description', async () => {
    await expect(submitIdea(db, { userId: AUTHOR, ...IDEA, title: 'ab' }, NOW)).rejects.toThrow();
    await expect(
      submitIdea(db, { userId: AUTHOR, ...IDEA, description: 'a'.repeat(501) }, NOW)
    ).rejects.toThrow();
    expect(await stored()).toEqual([]);
  });
});
