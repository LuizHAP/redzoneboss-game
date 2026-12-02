'use server';

import { restartCareerWithTeam } from '@endzone/league/services/career/restartCareerWithTeam';
import { z } from 'zod';

import { requireAdminWithCareer } from '../me/deleteOwnCareers';
import { playerAction } from '../playerAction';
import type { ActionResult } from '../types';

import { captureServerEvent } from '@game/server/analytics/captureServerEvent';
import { getDatabase } from '@game/server/db/database';

const run = playerAction(
  z.undefined(),
  async (player) => {
    requireAdminWithCareer(player);
    const { deleted, career } = await restartCareerWithTeam(
      getDatabase(),
      player.userId,
      player.career.teamId
    );
    if (deleted.active !== null) {
      captureServerEvent(player, 'admin_career_restarted', {
        tool: 'reset_season',
        career_id: deleted.active.careerId,
        team_id: career.teamId,
        careers_deleted: deleted.careersDeleted,
        from_year: deleted.active.year,
        from_week: deleted.active.week,
      });
    }
    return { seasonId: career.seasonId };
  },
  { name: 'resetSeason', allowDismissed: true, refreshes: false, soloOnly: true }
);

export async function resetSeason(): Promise<ActionResult<{ seasonId: string }>> {
  return run(undefined);
}
