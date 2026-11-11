import type { RankingBoardKind } from '@endzone/shared/types/ranking';

export const RANKING_PATH = '/ranking';

export function rankingAddress(board: RankingBoardKind): string {
  return board === 'week' ? RANKING_PATH : `${RANKING_PATH}?board=${board}`;
}
