import type { Database } from '@endzone/database/types';
import { beforeEach, describe, expect, it } from 'vitest';

import { getRankingPage } from './getRankingPage';

import { openServerTestDatabase } from '@game/server/testing/serverTestDatabase';
import { signUpForTest } from '@game/server/testing/signUpForTest';
import { signInForTest } from '@game/server/testing/testSession';

const A = '7a1c2b3a-0000-4000-8000-00000000000a';

describe('the ranking read for the public page', () => {
  let db: Database;

  beforeEach(async () => {
    db = await openServerTestDatabase();
    await signUpForTest(db, A);
  });

  it('answers a visitor without a session, with no row of their own', async () => {
    const page = await getRankingPage();

    expect(page.me).toBeNull();
    expect(page.boards.week.rows).toEqual([]);
    expect(page.boards.week.resetsAt).not.toBeNull();
  });

  it("carries the signed-in coach's own rows", async () => {
    signInForTest(A);

    const page = await getRankingPage();

    expect(page.me).toEqual({ week: null, season: null, career: null });
  });
});
