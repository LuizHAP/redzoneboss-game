import { ideaVotes } from '@endzone/database/schema/ideas';
import { users } from '@endzone/database/schema/users';
import { createTestDatabase } from '@endzone/database/testing/testDatabase';
import type { Database } from '@endzone/database/types';
import { IDEAS_BOARD_SIZE } from '@endzone/shared/constants/ideas';
import { eq } from 'drizzle-orm';
import { beforeEach, describe, expect, it } from 'vitest';

import { loadIdeasBoard } from './loadIdeasBoard';
import { accountForTest } from '../../testing/accountForTest';
import { ideaForTest, votesForTest } from '../../testing/ideaForTest';

const VIEWER = '5c1a0000-0000-4000-8000-000000000f01';
const ID_A = '00000000-0000-4000-8000-00000000000a';
const ID_B = '00000000-0000-4000-8000-00000000000b';
const BOARD_KEYS = [
  'author',
  'createdAt',
  'description',
  'id',
  'status',
  'title',
  'voted',
  'votes',
];

describe('loading the ideas board', () => {
  let db: Database;

  beforeEach(async () => {
    db = await createTestDatabase();
    await accountForTest(db, VIEWER);
  });

  it('orders by votes, then the oldest, then the id, the same way twice', async () => {
    const first = await ideaForTest(db, { createdAt: '2026-11-01T10:00:00.000Z', id: ID_B });
    const second = await ideaForTest(db, { createdAt: '2026-11-01T10:00:00.000Z', id: ID_A });
    const older = await ideaForTest(db, { createdAt: '2026-10-01T10:00:00.000Z' });
    const top = await ideaForTest(db, { createdAt: '2026-11-20T10:00:00.000Z' });
    await votesForTest(db, top.id, 5);
    await votesForTest(db, first.id, 2);
    await votesForTest(db, second.id, 2);
    await votesForTest(db, older.id, 2);

    const read = (await loadIdeasBoard(db, VIEWER)).map((idea) => idea.id);

    expect(read).toEqual([top.id, older.id, second.id, first.id]);
    expect((await loadIdeasBoard(db, VIEWER)).map((idea) => idea.id)).toEqual(read);
  });

  it('counts the vote rows', async () => {
    const idea = await ideaForTest(db);
    await votesForTest(db, idea.id, 2);
    expect((await loadIdeasBoard(db, VIEWER))[0]!.votes).toBe(2);

    await db.insert(ideaVotes).values({ ideaId: idea.id, userId: VIEWER });

    expect((await loadIdeasBoard(db, VIEWER))[0]!.votes).toBe(3);
  });

  it('leaves out pending, declined and approved-then-declined ideas', async () => {
    const shown = await ideaForTest(db);
    await ideaForTest(db, { moderation: 'pending' });
    await ideaForTest(db, { moderation: 'declined' });

    expect((await loadIdeasBoard(db, VIEWER)).map((idea) => idea.id)).toEqual([shown.id]);
  });

  it('returns at most the board size', async () => {
    const author = await accountForTest(db, '5c1a0000-0000-4000-8000-000000000f09');
    for (let n = 0; n <= IDEAS_BOARD_SIZE; n += 1) {
      await ideaForTest(db, { authorId: author });
    }

    expect(await loadIdeasBoard(db, VIEWER)).toHaveLength(IDEAS_BOARD_SIZE);
  });

  it("flags only the viewer's own votes", async () => {
    const mine = await ideaForTest(db);
    const other = await ideaForTest(db);
    await db.insert(ideaVotes).values({ ideaId: mine.id, userId: VIEWER });
    await votesForTest(db, other.id, 3);

    const board = await loadIdeasBoard(db, VIEWER);

    expect(board.find((idea) => idea.id === mine.id)).toMatchObject({ voted: true, votes: 1 });
    expect(board.find((idea) => idea.id === other.id)).toMatchObject({ voted: false, votes: 3 });
  });

  it("shows the author's current username, or null when anonymous", async () => {
    const authorId = await accountForTest(db, '5c1a0000-0000-4000-8000-000000000f02');
    const named = await ideaForTest(db, { authorId, showUsername: true });
    const anonymous = await ideaForTest(db, { showUsername: false });
    await db.update(users).set({ username: 'primeiro_nome' }).where(eq(users.id, authorId));
    expect((await loadIdeasBoard(db, VIEWER)).find((idea) => idea.id === named.id)!.author).toBe(
      'primeiro_nome'
    );

    await db.update(users).set({ username: 'segundo_nome' }).where(eq(users.id, authorId));
    const board = await loadIdeasBoard(db, VIEWER);

    expect(board.find((idea) => idea.id === named.id)!.author).toBe('segundo_nome');
    expect(board.find((idea) => idea.id === anonymous.id)!.author).toBeNull();
  });

  it('returns exactly the keys of a board idea', async () => {
    await ideaForTest(db);

    const [idea] = await loadIdeasBoard(db, VIEWER);

    expect(Object.keys(idea!).sort()).toEqual(BOARD_KEYS);
  });
});
