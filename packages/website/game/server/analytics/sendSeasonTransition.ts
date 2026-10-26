import 'server-only';

import { seasons, teamStats } from '@endzone/database/schema/seasons';
import { teams } from '@endzone/database/schema/teams';
import type { SeasonTransition } from '@endzone/shared/types/season';
import { eq } from 'drizzle-orm';

import { captureServerEvent } from '@game/server/analytics/captureServerEvent';
import { getDatabase } from '@game/server/db/database';
import type { TeamPlayer } from '@game/server/session/types';

// The funnel's season steps: the playoffs starting with the player's seed, the season ending with
// the champion and how far the player's team went.
export async function sendSeasonTransition(
  player: TeamPlayer,
  seasonId: string,
  transition: SeasonTransition
): Promise<void> {
  if (transition !== 'playoffs_started' && transition !== 'season_completed') return;
  const db = getDatabase();
  const rows = await db
    .select({
      teamId: teamStats.teamId,
      seed: teamStats.playoffSeed,
      finish: teamStats.playoffFinish,
      abbreviation: teams.abbreviation,
      year: seasons.year,
    })
    .from(teamStats)
    .innerJoin(teams, eq(teams.id, teamStats.teamId))
    .innerJoin(seasons, eq(seasons.id, teamStats.seasonId))
    .where(eq(teamStats.seasonId, seasonId));
  const own = rows.find((row) => row.teamId === player.teamId);
  const year = rows[0]?.year ?? 0;
  if (transition === 'playoffs_started') {
    captureServerEvent(player, 'playoffs_started', { year, seed: own?.seed ?? null });
    return;
  }
  captureServerEvent(player, 'season_completed', {
    year,
    champion_team: rows.find((row) => row.finish === 'champion')?.abbreviation ?? '',
    finish: own?.finish ?? 'missed',
  });
}
