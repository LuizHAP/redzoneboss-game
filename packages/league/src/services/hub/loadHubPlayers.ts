import type { Database } from '@endzone/database/types';
import { eq } from 'drizzle-orm';

import type { HubPlayer } from '../../domains/hub/buildHubSnapshot/types';
import { rosterOf } from '../../repositories/roster/rosterOf';
import type { RosterScope } from '../../repositories/roster/types';

export async function loadHubPlayers(
  db: Database,
  scope: RosterScope,
  teamId: string,
  injured: Set<string>
): Promise<HubPlayer[]> {
  const roster = rosterOf(db, scope);
  const rows = await db
    .select({
      id: roster.id,
      firstName: roster.firstName,
      lastName: roster.lastName,
      position: roster.position,
      number: roster.number,
      overallRating: roster.overallRating,
      salary: roster.salary,
      isStarter: roster.isStarter,
    })
    .from(roster)
    .where(eq(roster.teamId, teamId));
  return rows.map((row) => ({ ...row, injured: injured.has(row.id) }));
}
