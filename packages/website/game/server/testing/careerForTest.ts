import type { Database } from '@endzone/database/types';
import { readActiveCareer } from '@endzone/league/services/career/readActiveCareer';
import type { ActiveCareer } from '@endzone/league/services/career/types';

import { signUpForTest } from './signUpForTest';

export const OTHER_CAREER_PLAYER = '7a1c2b3a-0000-4000-8000-0000000000dd';

// Another account's career, to check that nothing of it reaches the player under test.
export async function careerForTest(
  db: Database,
  teamId: string,
  userId: string = OTHER_CAREER_PLAYER
): Promise<ActiveCareer> {
  await signUpForTest(db, userId, teamId);
  const career = await readActiveCareer(db, userId);
  if (career === null) {
    throw new Error(`No career for ${userId}.`);
  }
  return career;
}
