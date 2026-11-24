import { leagueNews, type LeagueNewsRow } from '@endzone/database/schema/leagueNews';
import type { Database } from '@endzone/database/types';
import type { NewsType } from '@endzone/shared/types/news';
import { and, asc, desc, eq, inArray, lte, sql } from 'drizzle-orm';

import type { BuiltNews } from '../../domains/news/types';

export async function insertNews(
  db: Database,
  seasonId: string,
  week: number,
  items: BuiltNews[]
): Promise<number> {
  if (items.length === 0) return 0;
  const inserted = await db
    .insert(leagueNews)
    .values(items.map((item) => ({ ...item, id: crypto.randomUUID(), seasonId, week })))
    .onConflictDoNothing({ target: leagueNews.dedupeKey })
    .returning({ id: leagueNews.id });
  return inserted.length;
}

export async function performanceKeysOf(db: Database, seasonId: string): Promise<string[]> {
  const rows = await db
    .select({ key: leagueNews.dedupeKey })
    .from(leagueNews)
    .where(
      and(eq(leagueNews.seasonId, seasonId), inArray(leagueNews.type, ['performance', 'record']))
    );
  return rows.map((row) => row.key);
}

export interface NewsQuery {
  seasonId: string;
  throughWeek: number;
  type?: NewsType | undefined;
  limit: number;
  offset: number;
}

export function selectNewsRows(db: Database, query: NewsQuery): Promise<LeagueNewsRow[]> {
  return db
    .select()
    .from(leagueNews)
    .where(
      and(
        eq(leagueNews.seasonId, query.seasonId),
        lte(leagueNews.week, query.throughWeek),
        query.type ? eq(leagueNews.type, query.type) : undefined
      )
    )
    .orderBy(desc(leagueNews.week), desc(leagueNews.importance), asc(leagueNews.id))
    .limit(query.limit)
    .offset(query.offset);
}

export function selectPlayerNewsRows(
  db: Database,
  seasonId: string,
  throughWeek: number,
  playerId: string
): Promise<LeagueNewsRow[]> {
  return db
    .select()
    .from(leagueNews)
    .where(
      and(
        eq(leagueNews.seasonId, seasonId),
        lte(leagueNews.week, throughWeek),
        sql`${leagueNews.playerIds} @> ${JSON.stringify([playerId])}::jsonb`
      )
    )
    .orderBy(desc(leagueNews.week), desc(leagueNews.importance), asc(leagueNews.id));
}

export function selectTopNewsRows(
  db: Database,
  seasonId: string,
  throughWeek: number,
  limit: number
): Promise<LeagueNewsRow[]> {
  return db
    .select()
    .from(leagueNews)
    .where(and(eq(leagueNews.seasonId, seasonId), lte(leagueNews.week, throughWeek)))
    .orderBy(desc(leagueNews.importance), desc(leagueNews.week), asc(leagueNews.id))
    .limit(limit);
}

export function selectWeekHighlightRows(
  db: Database,
  seasonId: string,
  week: number
): Promise<LeagueNewsRow[]> {
  return db
    .select()
    .from(leagueNews)
    .where(
      and(
        eq(leagueNews.seasonId, seasonId),
        eq(leagueNews.week, week),
        eq(leagueNews.importance, 3)
      )
    )
    .orderBy(asc(leagueNews.type), asc(leagueNews.id));
}
