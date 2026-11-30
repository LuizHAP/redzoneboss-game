import { users } from '@endzone/database/schema/users';
import type { Database } from '@endzone/database/types';
import { groupForTest } from '@endzone/league/testing/groupForTest';
import { eq } from 'drizzle-orm';
import { beforeEach, describe, expect, it } from 'vitest';

import { getGroupsPage } from './getGroupsPage';

import { dismissCareerForTest } from '@game/server/testing/dismissCareerForTest';
import { playerForTest } from '@game/server/testing/playerForTest';
import { openServerTestDatabase } from '@game/server/testing/serverTestDatabase';
import { signUpForTest } from '@game/server/testing/signUpForTest';
import { teamPlayerForTest } from '@game/server/testing/teamPlayerForTest';

const FRIEND = '7a1c2b3a-0000-4000-8000-0000000000f1';
const LONE = '7a1c2b3a-0000-4000-8000-0000000000f2';

describe('the groups page read', () => {
  let db: Database;

  beforeEach(async () => {
    db = await openServerTestDatabase();
  });

  it("reads the signed-in player's groups", async () => {
    const player = await teamPlayerForTest(db);
    await signUpForTest(db, FRIEND);
    const own = await groupForTest(db, { ownerId: player.userId, name: 'Liga da Firma' });
    await groupForTest(db, { ownerId: FRIEND, name: 'Os Cornetas', memberIds: [player.userId] });
    await groupForTest(db, { ownerId: FRIEND, name: 'Outro Grupo' });

    const groups = await getGroupsPage(player);

    expect(groups.map((group) => group.name).sort()).toEqual(['Liga da Firma', 'Os Cornetas']);
    expect(groups.find((group) => group.id === own.id)).toMatchObject({
      isOwner: true,
      memberCount: 1,
    });
  });

  it('reads them for a player with no career', async () => {
    await signUpForTest(db, LONE);
    const player = await playerForTest(LONE);
    await groupForTest(db, { ownerId: player.userId });

    expect(player.career).toBeNull();
    expect(await getGroupsPage(player)).toHaveLength(1);
  });

  it('reads them for a dismissed coach', async () => {
    const player = await teamPlayerForTest(db);
    await groupForTest(db, { ownerId: player.userId });
    await dismissCareerForTest(db, player);
    const dismissed = await playerForTest(player.authUserId);

    expect(dismissed.career?.dismissed).toBe(true);
    expect(await getGroupsPage(dismissed)).toHaveLength(1);
  });

  it('answers no email, display name or account id', async () => {
    const player = await teamPlayerForTest(db);
    await signUpForTest(db, FRIEND);
    await db.update(users).set({ displayName: 'Nome Secreto' }).where(eq(users.id, FRIEND));
    await groupForTest(db, { ownerId: FRIEND, memberIds: [player.userId] });

    const text = JSON.stringify(await getGroupsPage(player));

    expect(text).not.toContain('@example.test');
    expect(text).not.toContain('Nome Secreto');
    expect(text).not.toContain(FRIEND);
    expect(text).not.toContain(player.userId);
  });
});
