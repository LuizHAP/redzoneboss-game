import { games } from '@endzone/database/schema/games';
import type { Database } from '@endzone/database/types';
import { and, eq, isNull } from 'drizzle-orm';

import type { RegularResult } from '../../domains/job/leagueJudgement/types';

export function loadSeasonRegularResults(db: Database, seasonId: string): Promise<RegularResult[]> {
  return db
    .select({
      week: games.week,
      homeTeamId: games.homeTeamId,
      awayTeamId: games.awayTeamId,
      homeScore: games.homeScore,
      awayScore: games.awayScore,
    })
    .from(games)
    .where(
      and(eq(games.seasonId, seasonId), eq(games.status, 'completed'), isNull(games.playoffRound))
    );
}
