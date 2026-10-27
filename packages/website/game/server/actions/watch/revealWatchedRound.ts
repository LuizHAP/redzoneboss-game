import 'server-only';

import { revealRoundTo } from '@endzone/league/services/watchGame/revealRoundTo';
import type { WatchedRound } from '@endzone/league/services/watchGame/types';

import { captureServerEvent } from '@game/server/analytics/captureServerEvent';
import { getDatabase } from '@game/server/db/database';
import type { TeamPlayer } from '@game/server/session/types';

/** Reveals the round to a clock and counts the watch's end when this call reached it. */
export async function revealWatchedRound(
  team: TeamPlayer,
  week: number,
  until: number,
  endedBy: 'watched' | 'skipped_to_end'
): Promise<WatchedRound> {
  const { round, endedNow } = await revealRoundTo(
    getDatabase(),
    { seasonId: team.career.seasonId, week },
    until
  );
  if (endedNow) {
    captureServerEvent(team, 'playoff_watch_ended', {
      view: 'round',
      playoff_round: round.playoffRound,
      game_id: null,
      ended_by: endedBy,
    });
  }
  return round;
}
