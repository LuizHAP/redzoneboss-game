import type { RankingBoard } from '@endzone/shared/types/ranking';

const DAY_MS = 24 * 60 * 60 * 1000;

export function rankingNote(board: RankingBoard, now: Date): string {
  if (board.kind === 'season') return "Each coach's best single season.";
  if (board.kind === 'career') return 'All games a coach has played, in every season.';
  const resets = board.resetsAt === null ? null : new Date(board.resetsAt);
  const days =
    resets === null ? 0 : Math.max(1, Math.ceil((resets.getTime() - now.getTime()) / DAY_MS));
  const start = 'This week, from Monday 00:00 UTC.';
  return resets === null
    ? start
    : `${start} It starts again in ${days} ${days === 1 ? 'day' : 'days'}.`;
}
