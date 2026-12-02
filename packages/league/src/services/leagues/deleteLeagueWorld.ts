import { careers } from '@endzone/database/schema/careers';
import { seasons } from '@endzone/database/schema/seasons';
import type { Database } from '@endzone/database/types';
import { eq } from 'drizzle-orm';

import { deleteLeague, selectLeagueForUpdate } from '../../repositories/leagues/leagueRows';
import { deleteCareerScope } from '../career/careerDeletion/deleteCareerScope';

export async function deleteLeagueWorld(
  tx: Database,
  leagueId: string
): Promise<{ deleted: boolean }> {
  const league = await selectLeagueForUpdate(tx, leagueId);
  if (league === null) return { deleted: false };

  const [world] = await tx
    .select({ id: careers.id })
    .from(careers)
    .where(eq(careers.leagueId, leagueId))
    .for('update');
  if (world) {
    const worldSeasons = await tx
      .select({ id: seasons.id })
      .from(seasons)
      .where(eq(seasons.careerId, world.id));
    await deleteCareerScope(tx, {
      careerIds: [world.id],
      seasonIds: worldSeasons.map((season) => season.id),
    });
  }
  await deleteLeague(tx, leagueId);
  return { deleted: true };
}
