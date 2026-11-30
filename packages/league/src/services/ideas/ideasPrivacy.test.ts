import { users } from '@endzone/database/schema/users';
import { createTestDatabase } from '@endzone/database/testing/testDatabase';
import type { Database } from '@endzone/database/types';
import { eq } from 'drizzle-orm';
import { beforeEach, describe, expect, it } from 'vitest';

import { loadIdeasBoard } from './loadIdeasBoard';
import { loadMyIdeas } from './loadMyIdeas';
import { accountForTest } from '../../testing/accountForTest';
import { ideaForTest, votesForTest } from '../../testing/ideaForTest';

const AUTHOR = '5c1a0000-0000-4000-8000-000000000f61';
const VIEWER = '5c1a0000-0000-4000-8000-000000000f62';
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

describe('what the board tells about its authors', () => {
  let db: Database;

  beforeEach(async () => {
    db = await createTestDatabase();
    await accountForTest(db, AUTHOR);
    await accountForTest(db, VIEWER);
    await db
      .update(users)
      .set({
        username: 'autor_secreto',
        displayName: 'Nome Completo Privado',
        phoneNumber: '+5511999990000',
        dateOfBirth: '1990-04-05',
        avatarUrl: 'https://example.test/avatar-privado.png',
        profilePictureUrl: 'https://example.test/foto-privada.png',
      })
      .where(eq(users.id, AUTHOR));
  });

  it('holds neither the username nor any account id for an anonymous idea', async () => {
    const idea = await ideaForTest(db, { authorId: AUTHOR, showUsername: false });
    await votesForTest(db, idea.id, 2);

    const text = JSON.stringify(await loadIdeasBoard(db, VIEWER));

    expect(text).not.toContain('autor_secreto');
    expect(text).not.toContain(AUTHOR);
    expect(text).not.toContain(VIEWER);
  });

  it('holds the username of a named idea and nothing else about the author', async () => {
    await ideaForTest(db, { authorId: AUTHOR, showUsername: true });

    const board = await loadIdeasBoard(db, VIEWER);
    const text = JSON.stringify(board);

    expect(board[0]!.author).toBe('autor_secreto');
    for (const secret of [
      AUTHOR,
      `${AUTHOR}@example.test`,
      '@',
      'Nome Completo Privado',
      '+5511999990000',
      '1990-04-05',
      'avatar-privado',
      'foto-privada',
    ]) {
      expect(text, secret).not.toContain(secret);
    }
  });

  it('returns board ideas with exactly the declared keys', async () => {
    await ideaForTest(db, { authorId: AUTHOR, showUsername: true });
    await ideaForTest(db, { showUsername: false });

    for (const idea of await loadIdeasBoard(db, VIEWER)) {
      expect(Object.keys(idea).sort()).toEqual(BOARD_KEYS);
    }
  });

  it("holds no email and no account id in the author's own list", async () => {
    await ideaForTest(db, { authorId: AUTHOR, showUsername: true });

    const { ideas } = await loadMyIdeas(db, AUTHOR);
    const text = JSON.stringify(ideas);

    expect(ideas.every((idea) => !('email' in idea) && !('userId' in idea))).toBe(true);
    expect(text).not.toContain(AUTHOR);
    expect(text).not.toContain('@');
  });
});
