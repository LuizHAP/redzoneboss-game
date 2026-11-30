import { groupJoinAttempts } from '@endzone/database/schema/groups';
import type { Database } from '@endzone/database/types';
import { sql } from 'drizzle-orm';
import { beforeEach, describe, expect, it } from 'vitest';

import { getJoinPage } from './getJoinPage';

import { openServerTestDatabase } from '@game/server/testing/serverTestDatabase';
import { teamPlayerForTest } from '@game/server/testing/teamPlayerForTest';

describe('the join page read', () => {
  let db: Database;
  let player: Awaited<ReturnType<typeof teamPlayerForTest>>;

  beforeEach(async () => {
    db = await openServerTestDatabase();
    player = await teamPlayerForTest(db);
  });

  it('returns a valid code, upper case and without dashes', async () => {
    expect(await getJoinPage(player, 'k7m4-qx9p')).toEqual({
      code: 'K7M4QX9P',
      lockedMinutes: null,
    });
  });

  it.each(['abc', '', 'K7M4QX9PZ', 'IIIIIIII'])('returns an empty code for "%s"', async (raw) => {
    expect((await getJoinPage(player, raw)).code).toBe('');
  });

  it('returns the minutes left when the account is locked', async () => {
    await db.execute(
      sql`insert into group_join_attempts (user_id, attempted_at)
          select ${player.userId}, now() - make_interval(mins => n) from generate_series(1, 5) n`
    );

    expect((await getJoinPage(player, '')).lockedMinutes).toBeGreaterThanOrEqual(9);
  });

  it('writes nothing', async () => {
    await getJoinPage(player, 'H3TWR8NB');

    expect(await db.select().from(groupJoinAttempts)).toEqual([]);
  });
});
