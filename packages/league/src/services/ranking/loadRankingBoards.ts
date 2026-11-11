import type { Database } from '@endzone/database/types';
import type { RankingBoardKind, RankingPage, RankingRow } from '@endzone/shared/types/ranking';
import { RANKING_BOARDS } from '@endzone/shared/types/ranking';

import { buildBoards } from '../../domains/ranking/buildBoards/buildBoards';
import { readPointBuckets, readRankedUsers } from '../../repositories/ranking/rankingRows';

// A constant number of reads, however many coaches there are. The clock is passed in so a board
// is a function of the stored rows and the moment.
export async function loadRankingBoards(
  db: Database,
  viewerUserId: string | null,
  now: Date = new Date()
): Promise<RankingPage> {
  const buckets = await readPointBuckets(db);
  const users = await readRankedUsers(db, [...new Set(buckets.map((bucket) => bucket.userId))]);
  const { boards, everyone } = buildBoards(buckets, users, now);
  const own = (kind: RankingBoardKind): RankingRow | null =>
    everyone[kind].find((row) => row.userId === viewerUserId) ?? null;
  return {
    boards,
    me:
      viewerUserId === null
        ? null
        : (Object.fromEntries(
            RANKING_BOARDS.map((kind) => [kind, own(kind)])
          ) as RankingPage['me']),
  };
}
