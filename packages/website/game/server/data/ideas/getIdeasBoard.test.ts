import { ideaVotes } from '@endzone/database/schema/ideas';
import type { Database } from '@endzone/database/types';
import { ideaForTest, votesForTest } from '@endzone/league/testing/ideaForTest';
import { beforeEach, describe, expect, it } from 'vitest';

import { getIdeasBoard } from './getIdeasBoard';

import { playerForTest } from '@game/server/testing/playerForTest';
import { openServerTestDatabase } from '@game/server/testing/serverTestDatabase';
import { signUpForTest } from '@game/server/testing/signUpForTest';

const PLAYER = '7a1c2b3a-0000-4000-8000-0000000000f3';

describe('reading the ideas board for a player', () => {
  let db: Database;

  beforeEach(async () => {
    db = await openServerTestDatabase();
    await signUpForTest(db, PLAYER);
  });

  it("flags the viewer's votes and counts them, not another account's", async () => {
    const mine = await ideaForTest(db);
    const theirs = await ideaForTest(db);
    const player = await playerForTest(PLAYER);
    await db.insert(ideaVotes).values({ ideaId: mine.id, userId: player.userId });
    await votesForTest(db, theirs.id, 2);

    const board = await getIdeasBoard(player);

    expect(board.votedCount).toBe(1);
    expect(board.ideas.find((idea) => idea.id === mine.id)?.voted).toBe(true);
    expect(board.ideas.find((idea) => idea.id === theirs.id)?.voted).toBe(false);
  });

  it('carries no account id in the page it hands the screen', async () => {
    const player = await playerForTest(PLAYER);
    await ideaForTest(db, { showUsername: false });

    const text = JSON.stringify(await getIdeasBoard(player));

    expect(text).not.toContain(player.userId);
    expect(text).not.toContain('@');
  });

  it('leaves out a pending idea of the viewer', async () => {
    const player = await playerForTest(PLAYER);
    await ideaForTest(db, { moderation: 'pending', authorId: player.userId });

    expect((await getIdeasBoard(player)).ideas).toEqual([]);
  });
});
