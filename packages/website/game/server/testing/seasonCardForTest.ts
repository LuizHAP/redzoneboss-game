import type { Database } from '@endzone/database/types';
import { sql } from 'drizzle-orm';

import type { TeamPlayer } from '@game/server/session/types';

export async function completeSeasonForTest(db: Database, player: TeamPlayer): Promise<void> {
  await db.execute(
    sql`update seasons set status = 'completed' where id = ${player.career.seasonId}`
  );
  await db.execute(
    sql`update team_stats set wins = 12, losses = 4, ties = 1, points_for = 410,
          points_against = 320, playoff_finish = 'divisional'
        where team_id = ${player.teamId} and season_id = ${player.career.seasonId}`
  );
}

export async function storedSeasonCardsForTest(db: Database) {
  const result = await db.execute(sql`select id, user_id, finish, year from season_cards`);
  return (
    result as unknown as { rows: { id: string; user_id: string; finish: string; year: number }[] }
  ).rows;
}
