import 'server-only';

import type { Database } from '@endzone/database/types';
import { teamGameOfWeek } from '@endzone/league/services/fastForward/fastForwardWeek/careerPosition';
import type { AdminCareer } from '@endzone/league/services/fastForward/listCareers/types';

import { liveGameFacade } from '@game/server/liveGame/liveGameFacade';

export async function finishTeamGame(
  db: Database,
  career: Pick<AdminCareer, 'teamId' | 'position'>
): Promise<void> {
  const { seasonId, week } = career.position;
  const game = await teamGameOfWeek(db, seasonId, career.teamId, week);
  if (game?.status === 'in_progress') {
    await liveGameFacade().finishLiveGame(game.id);
  }
}
