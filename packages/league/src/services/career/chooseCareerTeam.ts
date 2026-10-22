import type { Database } from '@endzone/database/types';

import { endCareer } from './endCareer';
import { readActiveCareer } from './readActiveCareer';
import { startCareer } from './startCareer';
import type { ActiveCareer } from './types';

// Choosing the career's own team again keeps the career; another team archives it and starts a
// new one, as leaving the team and choosing again would.
export async function chooseCareerTeam(
  db: Database,
  userId: string,
  teamId: string
): Promise<ActiveCareer> {
  return db.transaction(async (tx) => {
    const active = await readActiveCareer(tx, userId);
    if (active?.teamId === teamId) {
      return active;
    }
    if (active !== null) {
      await endCareer(tx, active.id);
    }
    return startCareer(tx, userId, teamId);
  });
}
