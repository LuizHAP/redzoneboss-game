import { users } from '@endzone/database/schema/users';
import type { Database } from '@endzone/database/types';
import { ideaForTest } from '@endzone/league/testing/ideaForTest';
import { eq } from 'drizzle-orm';
import { beforeEach, describe, expect, it } from 'vitest';

import { getNewIdeaPage } from './getNewIdeaPage';

import { playerForTest } from '@game/server/testing/playerForTest';
import { openServerTestDatabase } from '@game/server/testing/serverTestDatabase';
import { signUpForTest } from '@game/server/testing/signUpForTest';

const PLAYER = '7a1c2b3a-0000-4000-8000-0000000000f6';

describe('reading the new idea page', () => {
  let db: Database;

  beforeEach(async () => {
    db = await openServerTestDatabase();
    await signUpForTest(db, PLAYER);
  });

  it("returns the quota, the username and whether it was chosen, of the session's account", async () => {
    const player = await playerForTest(PLAYER);
    await ideaForTest(db, { authorId: player.userId });
    await ideaForTest(db);
    await db.update(users).set({ usernameChosen: false }).where(eq(users.id, player.userId));

    const page = await getNewIdeaPage(await playerForTest(PLAYER));

    expect(page).toEqual({
      quota: { used: 1, limit: 3, nextSlotAt: null },
      username: player.username,
      usernameChosen: false,
    });
  });
});
