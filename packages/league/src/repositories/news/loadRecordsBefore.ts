import { games } from '@endzone/database/schema/games';
import type { Database } from '@endzone/database/types';
import { and, eq, lt } from 'drizzle-orm';

import type { TeamRecord } from '../../domains/news/types';

export async function loadRecordsBefore(
  db: Database,
  seasonId: string,
  week: number
): Promise<Map<string, TeamRecord>> {
  const rows = await db
    .select({
      home: games.homeTeamId,
      away: games.awayTeamId,
      homeScore: games.homeScore,
      awayScore: games.awayScore,
    })
    .from(games)
    .where(and(eq(games.seasonId, seasonId), eq(games.status, 'completed'), lt(games.week, week)));

  const records = new Map<string, TeamRecord>();
  const of = (id: string) => {
    const record = records.get(id) ?? { wins: 0, losses: 0, ties: 0 };
    records.set(id, record);
    return record;
  };
  for (const row of rows) {
    const home = of(row.home);
    const away = of(row.away);
    if (row.homeScore === row.awayScore) {
      home.ties += 1;
      away.ties += 1;
    } else if (row.homeScore > row.awayScore) {
      home.wins += 1;
      away.losses += 1;
    } else {
      away.wins += 1;
      home.losses += 1;
    }
  }
  return records;
}
