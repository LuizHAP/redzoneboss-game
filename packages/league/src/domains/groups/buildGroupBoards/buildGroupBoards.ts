import type { GroupRankingBoard, GroupRankingRow } from '@endzone/shared/types/groups';
import { RANKING_BOARDS, type RankingBoardKind } from '@endzone/shared/types/ranking';

import type { GroupBoardsInput } from './types';
import { buildBoards } from '../../ranking/buildBoards/buildBoards';

// buildBoards drops everyone with 0 points; a group lists every member, so they are appended.
export function buildGroupBoards(
  input: GroupBoardsInput,
  now: Date
): Record<RankingBoardKind, GroupRankingBoard> {
  const { boards, everyone } = buildBoards(input.buckets, input.users, now);
  const ownerSees = input.viewerId === input.ownerId;

  const toRow = (
    userId: string,
    position: number,
    change: number | 'new',
    points: number
  ): GroupRankingRow => {
    const user = input.users.get(userId)!;
    const isMe = userId === input.viewerId;
    return {
      position,
      change,
      username: user.username,
      team: user.team,
      points,
      isMe,
      isOwner: userId === input.ownerId,
      memberId: ownerSees && !isMe ? userId : null,
    };
  };

  const board = (kind: RankingBoardKind): GroupRankingBoard => {
    const ranked = everyone[kind];
    const rankedIds = new Set(ranked.map((row) => row.userId));
    const unranked = [...input.users]
      .filter(([userId]) => !rankedIds.has(userId))
      .sort(([, a], [, b]) => a.username.localeCompare(b.username));

    return {
      kind,
      rows: [
        ...ranked.map((row) => toRow(row.userId, row.position, row.change, row.points)),
        ...unranked.map(([userId], index) => toRow(userId, ranked.length + index + 1, 0, 0)),
      ],
      startsAt: boards[kind].startsAt,
      resetsAt: boards[kind].resetsAt,
    };
  };

  return Object.fromEntries(RANKING_BOARDS.map((kind) => [kind, board(kind)])) as Record<
    RankingBoardKind,
    GroupRankingBoard
  >;
}
