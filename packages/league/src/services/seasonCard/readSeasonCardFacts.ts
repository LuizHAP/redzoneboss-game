import { seasons, teamStats } from '@endzone/database/schema/seasons';
import type { Database } from '@endzone/database/types';
import { CITY_ONLY_TEAMS } from '@endzone/shared/constants/cityOnlyTeams';
import type { SeasonCardFacts } from '@endzone/shared/types/seasonCard';
import { and, eq } from 'drizzle-orm';

import type { CreateSeasonCardInput } from './types';
import { ApiError } from '../../errors/apiError';
import { loadRankingBoards } from '../ranking/loadRankingBoards';

const NOT_OVER = 'The season is not over yet';

export async function readSeasonCardFacts(
  db: Database,
  input: CreateSeasonCardInput,
  now: Date
): Promise<SeasonCardFacts> {
  const [season] = await db
    .select({ year: seasons.year })
    .from(seasons)
    .where(
      and(
        eq(seasons.id, input.seasonId),
        eq(seasons.careerId, input.careerId),
        eq(seasons.status, 'completed')
      )
    );
  const [stats] = season
    ? await db
        .select()
        .from(teamStats)
        .where(and(eq(teamStats.teamId, input.teamId), eq(teamStats.seasonId, input.seasonId)))
    : [];
  const city = CITY_ONLY_TEAMS[input.teamId]?.city;
  if (!season || !stats || city === undefined) {
    throw new ApiError(NOT_OVER, 409);
  }
  const boards = await loadRankingBoards(db, input.userId, now);
  return {
    username: input.username,
    year: season.year,
    wins: stats.wins,
    losses: stats.losses,
    ties: stats.ties,
    pointsFor: stats.pointsFor,
    pointsAgainst: stats.pointsAgainst,
    finish: stats.playoffFinish ?? 'missed',
    city,
    rankingPosition: boards.me?.career?.position ?? null,
  };
}
