import type { Database } from '@endzone/database/types';
import { v4 as uuidv4 } from 'uuid';

import { CareerAlreadyActiveError } from './careerAlreadyActiveError';
import { createWorldRows } from './createWorldRows';
import { readActiveCareer } from './readActiveCareer';
import type { ActiveCareer } from './types';
import { openFirstGameQuestion } from '../press/openFirstGameQuestion';

export async function startCareer(
  db: Database,
  userId: string,
  teamId: string
): Promise<ActiveCareer> {
  return db.transaction(async (tx) => {
    if ((await readActiveCareer(tx, userId)) !== null) {
      throw new CareerAlreadyActiveError();
    }
    const careerId = uuidv4();
    const seasonId = uuidv4();

    await createWorldRows(tx, { careerId, seasonId, owner: { userId, teamId } });
    await openFirstGameQuestion(tx, { careerId, seasonId, teamId });
    return { id: careerId, teamId, seasonId };
  });
}
