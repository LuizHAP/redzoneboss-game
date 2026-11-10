import 'server-only';

import { teamStats } from '@endzone/database/schema/seasons';
import { loadJobPage } from '@endzone/league/services/job/loadJobPage';
import type { JobPage } from '@endzone/shared/types/job';
import { and, eq } from 'drizzle-orm';

import { getDatabase } from '@game/server/db/database';
import type { TeamPlayer } from '@game/server/session/types';

const NO_RECORD = { wins: 0, losses: 0, ties: 0 };

export async function getJobPage(player: TeamPlayer): Promise<JobPage> {
  const db = getDatabase();
  const { id, seasonId } = player.career;
  const [row] = await db
    .select({ wins: teamStats.wins, losses: teamStats.losses, ties: teamStats.ties })
    .from(teamStats)
    .where(and(eq(teamStats.seasonId, seasonId), eq(teamStats.teamId, player.teamId)))
    .limit(1);
  return loadJobPage(db, id, seasonId, player.teamId, row ?? NO_RECORD);
}
