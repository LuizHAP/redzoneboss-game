import type { GroupPage, GroupRankingBoard, GroupRankingRow } from '@endzone/shared/types/groups';
import type { RankingBoardKind } from '@endzone/shared/types/ranking';

import { hubTeams } from './hubSnapshot';

export const GROUP_ID = '2f8c1d7e-0000-4000-8000-000000000001';

export function makeGroupRow(overrides: Partial<GroupRankingRow> = {}): GroupRankingRow {
  return {
    position: 1,
    change: 0,
    username: 'maria_blitz',
    team: hubTeams.GB!,
    points: 34,
    isMe: false,
    isOwner: false,
    memberId: null,
    ...overrides,
  };
}

export function makeGroupBoard(
  kind: RankingBoardKind,
  rows: GroupRankingRow[],
  overrides: Partial<GroupRankingBoard> = {}
): GroupRankingBoard {
  const week = kind === 'week';
  return {
    kind,
    rows,
    startsAt: week ? '2026-11-09T00:00:00.000Z' : null,
    resetsAt: week ? '2026-11-16T00:00:00.000Z' : null,
    ...overrides,
  };
}

export const GROUP_ROWS: GroupRankingRow[] = [
  makeGroupRow({ position: 1, change: 2, username: 'maria_blitz', points: 34, isOwner: true }),
  makeGroupRow({ position: 2, change: 0, username: 'dudu_sack', points: 29 }),
  makeGroupRow({ position: 3, change: -1, username: 'lpansarini', points: 21, isMe: true }),
  makeGroupRow({ position: 4, change: 'new', username: 'bia_redzone', points: 12 }),
  makeGroupRow({ position: 5, change: 0, username: 'nanda_qb', points: 0, team: null }),
];

export function makeGroupPage(
  rows: GroupRankingRow[] = GROUP_ROWS,
  group: Partial<GroupPage['group']> = {}
): GroupPage {
  return {
    group: {
      id: GROUP_ID,
      name: 'Os Cornetas',
      code: 'K7M4QX9P',
      ownerUsername: 'maria_blitz',
      isOwner: false,
      memberCount: 8,
      ...group,
    },
    boards: {
      week: makeGroupBoard('week', rows),
      season: makeGroupBoard('season', rows),
      career: makeGroupBoard('career', rows),
    },
  };
}
