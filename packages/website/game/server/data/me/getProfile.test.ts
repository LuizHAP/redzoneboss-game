import { teams } from '@endzone/database/schema/teams';
import { users, userSettings } from '@endzone/database/schema/users';
import type { Database } from '@endzone/database/types';
import { eq } from 'drizzle-orm';
import { beforeEach, describe, expect, it } from 'vitest';

import { getProfile } from './getProfile';

import { playerForTest } from '@game/server/testing/playerForTest';
import { openServerTestDatabase } from '@game/server/testing/serverTestDatabase';
import { signUpForTest } from '@game/server/testing/signUpForTest';

const A = '7a1c2b3a-0000-4000-8000-00000000000a';
const B = '7a1c2b3a-0000-4000-8000-00000000000b';

describe("the player's profile", () => {
  let db: Database;
  let teamId: string;

  beforeEach(async () => {
    db = await openServerTestDatabase();
    teamId = (await db.select({ id: teams.id }).from(teams).limit(1))[0]!.id;
    await signUpForTest(db, A, teamId);
    await signUpForTest(db, B);
    await db.update(users).set({ displayName: 'Player B' }).where(eq(users.id, B));
    await db.insert(userSettings).values({ id: 'settings-b', userId: B, theme: 'dark' });
  });

  it("is the player's own record, team and settings, never another player's", async () => {
    const profile = await getProfile(await playerForTest(A));

    expect(profile?.user).toMatchObject({
      id: A,
      email: `${A}@example.test`,
      displayName: null,
      lastLoginAt: null,
    });
    expect(profile?.user.createdAt).toMatch(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/);
    expect(profile?.favoriteTeam).toMatchObject({ id: teamId });
    expect(profile?.settings).toBeNull();
    expect(profile?.rankingVisible).toBe(true);
  });

  it('carries the ranking visibility the player chose', async () => {
    await db.update(users).set({ showInRanking: false }).where(eq(users.id, B));

    expect((await getProfile(await playerForTest(B)))?.rankingVisible).toBe(false);
    expect((await getProfile(await playerForTest(A)))?.rankingVisible).toBe(true);
  });

  it('carries the settings once the player has saved them', async () => {
    const profile = await getProfile(await playerForTest(B));

    expect(profile?.user.displayName).toBe('Player B');
    expect(profile?.favoriteTeam).toBeNull();
    expect(profile?.settings).toEqual({
      theme: 'dark',
      soundEnabled: true,
      notificationsEnabled: true,
      autoSaveEnabled: true,
      difficultyLevel: 'pro',
      gameSpeed: 'normal',
    });
  });
});
