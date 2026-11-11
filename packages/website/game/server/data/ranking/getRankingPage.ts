import 'server-only';

import { loadRankingBoards } from '@endzone/league/services/ranking/loadRankingBoards';
import type { RankingPage } from '@endzone/shared/types/ranking';

import { getDatabase } from '@game/server/db/database';
import { readSessionUserId } from '@game/server/session/readSessionUserId';

// The page is public: no session is a visitor, never a redirect. The session's account id is the
// users row id.
export async function getRankingPage(): Promise<RankingPage> {
  const viewerUserId = await readSessionUserId();
  return loadRankingBoards(getDatabase(), viewerUserId);
}
