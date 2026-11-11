import type { HubTeamSummary } from './hub';

export const RANKING_BOARDS = ['week', 'season', 'career'] as const;
export type RankingBoardKind = (typeof RANKING_BOARDS)[number];

export interface RankingRow {
  position: number;
  /** Places gained (positive) or lost (negative); 0 for none; `'new'` when not on the earlier board */
  change: number | 'new';
  userId: string;
  username: string;
  team: HubTeamSummary | null;
  points: number;
}

export interface RankingBoard {
  kind: RankingBoardKind;
  /** At most 100 rows */
  rows: RankingRow[];
  /** The week board only: the Monday 00:00 UTC it counts from and the next one */
  startsAt: string | null;
  resetsAt: string | null;
}

export interface RankingPage {
  boards: Record<RankingBoardKind, RankingBoard>;
  /** The signed-in coach's own row on each board, also outside the first 100; null if not visible */
  me: Record<RankingBoardKind, RankingRow | null> | null;
}
