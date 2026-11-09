import type { LeagueNewsRow } from '@endzone/database/schema/leagueNews';
import type { Database } from '@endzone/database/types';
import type { NewsType } from '@endzone/shared/types/news';

import { selectNewsRows } from '../../repositories/news/newsRows';

export interface ListLeagueNewsInput {
  seasonId: string;
  throughWeek: number;
  type?: NewsType | undefined;
  page: number;
  pageSize: number;
}

export async function listLeagueNews(
  db: Database,
  input: ListLeagueNewsInput
): Promise<{ items: LeagueNewsRow[]; hasMore: boolean }> {
  const rows = await selectNewsRows(db, {
    seasonId: input.seasonId,
    throughWeek: input.throughWeek,
    type: input.type,
    limit: input.pageSize + 1,
    offset: (input.page - 1) * input.pageSize,
  });
  return { items: rows.slice(0, input.pageSize), hasMore: rows.length > input.pageSize };
}
