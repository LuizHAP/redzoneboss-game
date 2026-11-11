import 'server-only';

import { users, userSettings } from '@endzone/database/schema/users';
import { readVisibility } from '@endzone/league/repositories/ranking/rankingRows';
import { eq } from 'drizzle-orm';

import { getMyTeam } from './getMyTeam';
import { profileSettingsColumns, profileUserColumns, toProfileUser } from './profileColumns';
import type { Profile } from './types';

import { getDatabase } from '@game/server/db/database';
import type { VerifiedPlayer } from '@game/server/session/types';

export async function getProfile(player: VerifiedPlayer): Promise<Profile | null> {
  const db = getDatabase();
  const [user] = await db
    .select(profileUserColumns)
    .from(users)
    .where(eq(users.id, player.userId))
    .limit(1);
  if (user === undefined) {
    return null;
  }
  const [settings] = await db
    .select(profileSettingsColumns)
    .from(userSettings)
    .where(eq(userSettings.userId, player.userId))
    .limit(1);
  return {
    user: toProfileUser(user),
    favoriteTeam: await getMyTeam(player),
    settings: settings ?? null,
    rankingVisible: await readVisibility(db, player.userId),
  };
}
