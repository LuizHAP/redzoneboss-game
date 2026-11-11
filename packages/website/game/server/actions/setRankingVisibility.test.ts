import { users } from '@endzone/database/schema/users';
import type { Database } from '@endzone/database/types';
import { eq } from 'drizzle-orm';
import { beforeEach, describe, expect, it } from 'vitest';

import { setRankingVisibility } from './setRankingVisibility';

import type { TeamPlayer } from '@game/server/session/types';
import { openServerTestDatabase } from '@game/server/testing/serverTestDatabase';
import { teamPlayerForTest } from '@game/server/testing/teamPlayerForTest';
import { serverEventsForTest } from '@game/server/testing/testAnalytics';

describe('showing or hiding the player on the coach ranking', () => {
  let db: Database;
  let player: TeamPlayer;

  const storedVisibility = async () =>
    (await db.select({ v: users.showInRanking }).from(users).where(eq(users.id, player.userId)))[0]!
      .v;

  beforeEach(async () => {
    db = await openServerTestDatabase();
    player = await teamPlayerForTest(db);
  });

  it('hides the player, stores the choice and counts it', async () => {
    expect(await setRankingVisibility({ visible: false })).toEqual({
      ok: true,
      data: { visible: false },
    });

    expect(await storedVisibility()).toBe(false);
    expect(serverEventsForTest('ranking_visibility_changed')).toEqual([
      {
        person: expect.objectContaining({ authUserId: player.authUserId }),
        event: 'ranking_visibility_changed',
        properties: { visible: false },
      },
    ]);
  });

  it('shows the player again', async () => {
    await setRankingVisibility({ visible: false });

    expect(await setRankingVisibility({ visible: true })).toEqual({
      ok: true,
      data: { visible: true },
    });
    expect(await storedVisibility()).toBe(true);
    expect(
      serverEventsForTest('ranking_visibility_changed').map((event) => event.properties)
    ).toEqual([{ visible: false }, { visible: true }]);
  });

  it('refuses a value that is not a boolean and counts nothing', async () => {
    expect(await setRankingVisibility({ visible: 'no' as unknown as boolean })).toMatchObject({
      ok: false,
      error: 'invalid_input',
    });
    expect(serverEventsForTest('ranking_visibility_changed')).toEqual([]);
    expect(await storedVisibility()).toBe(true);
  });

  it('refuses without a session and changes nothing', async () => {
    const { signOutForTest } = await import('@game/server/testing/testSession');
    signOutForTest();

    expect(await setRankingVisibility({ visible: false })).toEqual({
      ok: false,
      error: 'not_signed_in',
    });
    expect(serverEventsForTest('ranking_visibility_changed')).toEqual([]);
    expect(await storedVisibility()).toBe(true);
  });
});
