import { RANKING_BOARDS, type RankingBoardKind } from '@endzone/shared/types/ranking';

type Raw = string | string[] | undefined;

export function readGroupBoardQuery(params: Record<string, Raw>): { board: RankingBoardKind } {
  const raw = Array.isArray(params.board) ? params.board[0] : params.board;
  return { board: RANKING_BOARDS.find((known) => known === raw) ?? 'week' };
}
