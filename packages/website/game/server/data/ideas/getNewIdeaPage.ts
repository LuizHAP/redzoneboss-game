import 'server-only';

import { readIdeaQuota } from '@endzone/league/services/ideas/readIdeaQuota';
import type { IdeaQuota } from '@endzone/shared/types/ideas';

import { getDatabase } from '@game/server/db/database';
import type { VerifiedPlayer } from '@game/server/session/types';

export async function getNewIdeaPage(
  player: VerifiedPlayer
): Promise<{ quota: IdeaQuota; username: string; usernameChosen: boolean }> {
  return {
    quota: await readIdeaQuota(getDatabase(), player.userId),
    username: player.username,
    usernameChosen: player.usernameChosen,
  };
}
