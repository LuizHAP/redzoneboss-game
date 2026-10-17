import { teams } from '@endzone/database/schema/teams';
import { users, userSettings } from '@endzone/database/schema/users';
import type { Database } from '@endzone/database/types';
import { asc, eq } from 'drizzle-orm';

import { openServerTestDatabase } from './serverTestDatabase';
import { signUpForTest } from './signUpForTest';

export const PLAYER_A = '7a1c2b3a-0000-4000-8000-0000000000aa';
export const PLAYER_B = '7a1c2b3a-0000-4000-8000-0000000000bb';

// Player B has a team, a display name and saved settings, so a change that reached B shows.
export async function twoPlayersForTest(): Promise<{ db: Database; teamIds: string[] }> {
  const db = await openServerTestDatabase();
  const teamIds = (await db.select({ id: teams.id }).from(teams).orderBy(asc(teams.id))).map(
    (row) => row.id
  );
  await signUpForTest(db, PLAYER_A, teamIds[0]);
  await signUpForTest(db, PLAYER_B, teamIds[1]);
  await db.update(users).set({ displayName: 'Player B' }).where(eq(users.id, PLAYER_B));
  await db.insert(userSettings).values({
    id: 'settings-b',
    userId: PLAYER_B,
    theme: 'dark',
    tutorialProgress: '{"franchise":true}',
    lastTutorialStep: 'franchise-welcome',
  });
  return { db, teamIds };
}

export async function rowsOf(db: Database, userId: string) {
  const [user] = await db.select().from(users).where(eq(users.id, userId));
  const [settings] = await db.select().from(userSettings).where(eq(userSettings.userId, userId));
  return { user, settings: settings ?? null };
}
