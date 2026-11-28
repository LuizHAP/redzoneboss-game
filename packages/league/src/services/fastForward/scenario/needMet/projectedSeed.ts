import { teams } from '@endzone/database/schema/teams';
import type { Database } from '@endzone/database/types';
import { eq } from 'drizzle-orm';

import { StandingsCalculatorService } from '../../../../domains/standings/standingsCalculatorService';
import { DrizzleGameRepository } from '../../../../repositories/game/drizzleGameRepository';
import { DrizzleSeasonRepository } from '../../../../repositories/season/drizzleSeasonRepository';
import { DrizzleTeamRepository } from '../../../../repositories/team/drizzleTeamRepository';

// The seed the team would get if the regular season ended now, seeded as startPlayoffs seeds it.
export async function projectedSeed(
  tx: Database,
  seasonId: string,
  teamId: string
): Promise<number | null> {
  const [team] = await tx
    .select({ conference: teams.conference })
    .from(teams)
    .where(eq(teams.id, teamId));
  if (team === undefined) return null;
  const standings = new StandingsCalculatorService(
    new DrizzleTeamRepository(tx),
    new DrizzleSeasonRepository(tx),
    new DrizzleGameRepository(tx)
  );
  const seeds = await standings.calculatePlayoffSeeds(seasonId, team.conference);
  return seeds.find((seed) => seed.team.id === teamId)?.seed ?? null;
}
