import { computeTeamRecordDeltas } from '../recordGameResult/computeTeamRecordDeltas';
import type { RecalculateSeasonDeps } from '../recordGameResult/types';

/**
 * Rebuilds a season's team records from scratch: resets every team's record to
 * zero, then replays each completed game through the SAME record math
 * ({@link computeTeamRecordDeltas}) the per-game path uses.
 *
 * This is the full-season counterpart to `recordGameResult` and shares its
 * single source of truth, so incremental and recalculated standings can never
 * diverge. Useful for repairing records when a sim didn't persist correctly.
 */
export async function recalculateSeason(
  deps: RecalculateSeasonDeps,
  seasonId: string
): Promise<void> {
  await deps.recordStore.resetSeason(seasonId);

  const completedGames = await deps.recordStore.listCompletedGames(seasonId);
  for (const game of completedGames) {
    if (game.playoffRound != null) continue;
    const [homeDelta, awayDelta] = computeTeamRecordDeltas(
      { home: game.homeScore, away: game.awayScore },
      game.homeTeamId,
      game.awayTeamId
    );
    await deps.recordStore.applyTeamRecordDelta(seasonId, homeDelta);
    await deps.recordStore.applyTeamRecordDelta(seasonId, awayDelta);
  }
}
