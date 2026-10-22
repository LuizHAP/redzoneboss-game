import { teams } from '@endzone/database/schema/teams';
import type { Database } from '@endzone/database/types';

import { playerForTest } from './playerForTest';
import { signUpForTest } from './signUpForTest';

import type { TeamPlayer } from '@game/server/session/types';

export const TEAM_PLAYER = '7a1c2b3a-0000-4000-8000-0000000000cc';

export async function teamPlayerForTest(db: Database): Promise<TeamPlayer> {
  const [team] = await db.select({ id: teams.id }).from(teams).limit(1);
  if (team === undefined) {
    throw new Error('The test database has no teams.');
  }
  await signUpForTest(db, TEAM_PLAYER, team.id);
  const player = await playerForTest(TEAM_PLAYER);
  if (player.career === null) {
    throw new Error('The team player has no career.');
  }
  return { ...player, teamId: player.career.teamId, career: player.career };
}
