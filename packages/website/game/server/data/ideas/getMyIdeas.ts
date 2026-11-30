import 'server-only';

import { loadMyIdeas } from '@endzone/league/services/ideas/loadMyIdeas';
import type { IdeaQuota, MyIdea } from '@endzone/shared/types/ideas';

import { getDatabase } from '@game/server/db/database';
import type { VerifiedPlayer } from '@game/server/session/types';

export async function getMyIdeas(
  player: VerifiedPlayer
): Promise<{ ideas: MyIdea[]; quota: IdeaQuota; username: string }> {
  const mine = await loadMyIdeas(getDatabase(), player.userId);
  return { ...mine, username: player.username };
}
