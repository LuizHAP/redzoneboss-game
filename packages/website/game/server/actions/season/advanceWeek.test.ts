import { games } from '@endzone/database/schema/games';
import { seasons } from '@endzone/database/schema/seasons';
import type { Database } from '@endzone/database/types';
import { eq } from 'drizzle-orm';
import { beforeEach, describe, expect, it } from 'vitest';

import { advanceWeek } from './advanceWeek';

import { openServerTestDatabase } from '@game/server/testing/serverTestDatabase';
import { teamPlayerForTest } from '@game/server/testing/teamPlayerForTest';

describe('advancing the week', () => {
  let db: Database;

  beforeEach(async () => {
    db = await openServerTestDatabase();
    await teamPlayerForTest(db);
  });

  it('refuses while a game of the week is not over, saying how many', async () => {
    const result = await advanceWeek({ week: 1 });

    expect(result).toEqual({
      ok: false,
      error: 'not_allowed',
      message: expect.stringMatching(/^Cannot advance past week 1: 16 game\(s\)/),
    });
    expect((await db.select().from(seasons))[0]!.currentWeek).toBe(1);
  });

  it('moves the season to the next week once every game of it is over', async () => {
    await db.update(games).set({ status: 'completed' }).where(eq(games.week, 1));

    expect(await advanceWeek({ week: 1 })).toEqual({ ok: true, data: { currentWeek: 2 } });
    expect((await db.select().from(seasons))[0]!.currentWeek).toBe(2);
  });

  it('refuses a week that is not a week', async () => {
    expect(await advanceWeek({ week: 0 })).toMatchObject({ ok: false, error: 'invalid_input' });
  });
});
