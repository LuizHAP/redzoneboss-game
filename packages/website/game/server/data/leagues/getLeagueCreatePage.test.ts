import type { Database } from '@endzone/database/types';
import { sql } from 'drizzle-orm';
import { beforeEach, describe, expect, it } from 'vitest';

import { getLeagueCreatePage } from './getLeagueCreatePage';

import { playerForTest } from '@game/server/testing/playerForTest';
import { openServerTestDatabase } from '@game/server/testing/serverTestDatabase';
import { teamPlayerForTest } from '@game/server/testing/teamPlayerForTest';

const redirectTo = (path: string) =>
  expect.objectContaining({ digest: expect.stringContaining(`;${path};`) });

describe('the create league reader', () => {
  let db: Database;
  let player: Awaited<ReturnType<typeof teamPlayerForTest>>;

  beforeEach(async () => {
    db = await openServerTestDatabase();
    player = await teamPlayerForTest(db);
  });

  it('lists the 32 clubs once each, the 21:00 default and the username shown to members', async () => {
    const page = await getLeagueCreatePage(player);

    expect(page.clubs).toHaveLength(32);
    expect(new Set(page.clubs.map((club) => club.teamId)).size).toBe(32);
    expect(page.clubs.find((club) => club.teamId === 'team-gb')?.name).toBe('Green Bay Packers');
    expect(page.defaultTime).toBe('21:00');
    expect(page.username).toBe(player.username);
  });

  it('sends an account with no chosen username to choose one, back to this page', async () => {
    await db.execute(sql`update users set username_chosen = false where id = ${player.userId}`);

    await expect(getLeagueCreatePage(await playerForTest(player.authUserId))).rejects.toEqual(
      redirectTo('/play/username?returnUrl=%2Fplay%2Fgroups%2Fleague%2Fnew')
    );
  });
});
