import { games } from '@endzone/database/schema/games';
import { seasons, teamStats, type Season } from '@endzone/database/schema/seasons';
import { teams } from '@endzone/database/schema/teams';
import type { Database } from '@endzone/database/types';
import { createRandomGenerator } from '@endzone/engine/randomGenerator';
import { and, eq } from 'drizzle-orm';
import { v4 as uuidv4 } from 'uuid';

import { offseasonSeed } from '../../domains/offseason/offseasonSeed';
import { generateNflSchedule } from '../../domains/schedule/generateNflSchedule/generateNflSchedule';
import { copyBaseSchedule } from '../career/copyBaseSchedule';
import { readBaseSeason } from '../career/readBaseSeason';

// A career's first season plays the league's own schedule; every later one gets its own, by the
// NFL formula from the previous season's standings.
export async function scheduleSeason(tx: Database, season: Season): Promise<number> {
  const [previous] =
    season.careerId !== null
      ? await tx
          .select({ id: seasons.id })
          .from(seasons)
          .where(and(eq(seasons.careerId, season.careerId), eq(seasons.year, season.year - 1)))
      : [];
  if (!previous) return copyBaseSchedule(tx, await readBaseSeason(tx), season.id);

  const [league, ranks] = await Promise.all([
    tx
      .select({
        id: teams.id,
        conference: teams.conference,
        division: teams.division,
        stadiumId: teams.stadiumId,
      })
      .from(teams),
    tx
      .select({ teamId: teamStats.teamId, rank: teamStats.divisionRank })
      .from(teamStats)
      .where(eq(teamStats.seasonId, previous.id)),
  ]);
  const schedule = generateNflSchedule(
    {
      year: season.year,
      teams: league,
      divisionRank: new Map(ranks.flatMap((r) => (r.rank === null ? [] : [[r.teamId, r.rank]]))),
    },
    createRandomGenerator(offseasonSeed(`schedule:${season.careerId}:${season.year}`))
  );
  await tx
    .insert(games)
    .values(schedule.map((game) => ({ ...game, id: uuidv4(), seasonId: season.id })));
  return schedule.length;
}
