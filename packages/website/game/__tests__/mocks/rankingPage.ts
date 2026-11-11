import type {
  RankingBoard,
  RankingBoardKind,
  RankingPage,
  RankingRow,
} from '@endzone/shared/types/ranking';

import { hubTeams } from './hubSnapshot';

export function makeRankingRow(overrides: Partial<RankingRow> = {}): RankingRow {
  return {
    position: 1,
    change: 0,
    userId: 'user-1',
    username: 'coachlu',
    team: hubTeams.GB!,
    points: 126,
    ...overrides,
  };
}

export function makeRankingRows(count: number): RankingRow[] {
  return Array.from({ length: count }, (_, index) =>
    makeRankingRow({
      position: index + 1,
      userId: `user-${index + 1}`,
      username: `coach_${index + 1}`,
      points: 200 - index * 10,
    })
  );
}

export function makeRankingBoard(
  kind: RankingBoardKind,
  rows: RankingRow[] = [],
  overrides: Partial<RankingBoard> = {}
): RankingBoard {
  const week = kind === 'week';
  return {
    kind,
    rows,
    startsAt: week ? '2026-11-09T00:00:00.000Z' : null,
    resetsAt: week ? '2026-11-16T00:00:00.000Z' : null,
    ...overrides,
  };
}

export function makeRankingPage(
  rows: RankingRow[] = makeRankingRows(7),
  me: RankingPage['me'] = null
): RankingPage {
  return {
    boards: {
      week: makeRankingBoard('week', rows),
      season: makeRankingBoard('season', rows),
      career: makeRankingBoard('career', rows),
    },
    me,
  };
}
