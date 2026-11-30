import type { Database } from '@endzone/database/types';
import { ideaForTest } from '@endzone/league/testing/ideaForTest';
import { beforeEach, describe, expect, it } from 'vitest';

import { getMyIdeas } from './getMyIdeas';

import { playerForTest } from '@game/server/testing/playerForTest';
import { openServerTestDatabase } from '@game/server/testing/serverTestDatabase';
import { signUpForTest } from '@game/server/testing/signUpForTest';

const PLAYER = '7a1c2b3a-0000-4000-8000-0000000000f7';

describe('reading my ideas', () => {
  let db: Database;

  beforeEach(async () => {
    db = await openServerTestDatabase();
    await signUpForTest(db, PLAYER);
  });

  it("returns only the verified player's ideas, with the quota and the username", async () => {
    const player = await playerForTest(PLAYER);
    const mine = await ideaForTest(db, { authorId: player.userId, moderation: 'pending' });
    await ideaForTest(db, { moderation: 'pending' });
    await ideaForTest(db, { moderation: 'approved' });

    const page = await getMyIdeas(player);

    expect(page.ideas.map((idea) => idea.id)).toEqual([mine.id]);
    expect(page.quota).toEqual({ used: 1, limit: 3, nextSlotAt: null });
    expect(page.username).toBe(player.username);
  });
});
