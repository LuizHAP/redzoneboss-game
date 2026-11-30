import type { Database } from '@endzone/database/types';
import { takeMark } from '@endzone/league/services/fastForward/fastForwardMark/fastForwardMark';
import { groupForTest } from '@endzone/league/testing/groupForTest';
import { beforeEach, describe, expect, it } from 'vitest';

import { leaveGroup } from './leaveGroup';

import { dismissCareerForTest } from '@game/server/testing/dismissCareerForTest';
import { playerForTest } from '@game/server/testing/playerForTest';
import { openServerTestDatabase } from '@game/server/testing/serverTestDatabase';
import { signUpForTest } from '@game/server/testing/signUpForTest';
import { teamPlayerForTest } from '@game/server/testing/teamPlayerForTest';
import { serverEventsForTest } from '@game/server/testing/testAnalytics';
import { closeGameForTest } from '@game/server/testing/testGameFlag';

import { groupRefusalMessage } from '@/lib/groups/groupMessages';

const FRIEND = '7a1c2b3a-0000-4000-8000-0000000000f1';

describe('leaving a group', () => {
  let db: Database;
  let player: Awaited<ReturnType<typeof teamPlayerForTest>>;

  beforeEach(async () => {
    db = await openServerTestDatabase();
    player = await teamPlayerForTest(db);
    await signUpForTest(db, FRIEND);
  });

  it('leaves and says the group stays, with no event', async () => {
    const group = await groupForTest(db, { ownerId: FRIEND, memberIds: [player.userId] });

    expect(await leaveGroup({ groupId: group.id })).toEqual({
      ok: true,
      data: { groupDeleted: false },
    });
    expect(serverEventsForTest('group_joined')).toEqual([]);
  });

  it('says the group ended when the last member leaves', async () => {
    const group = await groupForTest(db, { ownerId: player.userId });

    expect(await leaveGroup({ groupId: group.id })).toEqual({
      ok: true,
      data: { groupDeleted: true },
    });
  });

  it('answers not_found for a group the caller is not in', async () => {
    const group = await groupForTest(db, { ownerId: FRIEND });

    expect(await leaveGroup({ groupId: group.id })).toEqual({
      ok: false,
      error: 'not_allowed',
      message: groupRefusalMessage('not_found'),
      code: 'not_found',
    });
  });

  it('works while the game is closed to the player', async () => {
    const group = await groupForTest(db, { ownerId: FRIEND, memberIds: [player.userId] });
    closeGameForTest();

    expect((await leaveGroup({ groupId: group.id })).ok).toBe(true);
  });

  it('works for a dismissed coach', async () => {
    const group = await groupForTest(db, { ownerId: FRIEND, memberIds: [player.userId] });
    await dismissCareerForTest(db, player);
    await playerForTest(player.authUserId);

    expect((await leaveGroup({ groupId: group.id })).ok).toBe(true);
  });

  it('works for a coach whose career is being fast-forwarded', async () => {
    const group = await groupForTest(db, { ownerId: FRIEND, memberIds: [player.userId] });
    const now = new Date();
    await takeMark(
      db,
      player.career.id,
      {
        adminUserId: '7a1c2b3a-0000-4000-8000-0000000096c1',
        target: { kind: 'superBowl' },
        fromYear: 2026,
        fromWeek: 1,
        startedAt: now.toISOString(),
        touchedAt: now.toISOString(),
      },
      now
    );

    expect((await leaveGroup({ groupId: group.id })).ok).toBe(true);
  });
});
