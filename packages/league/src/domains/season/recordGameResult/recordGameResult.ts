import { computeTeamRecordDeltas } from './computeTeamRecordDeltas';
import type { RecordGameResultDeps, RecordGameResultInput, RecordGameResultOutcome } from './types';

/**
 * Records a completed game's result into its season — the SINGLE writer every
 * simulation path funnels through.
 *
 * Steps (all sharing the same rules so instant, live, and worker games are
 * bookkept identically):
 *  1. mark the game row completed with its final score (idempotent)
 *  2. increment BOTH teams' season record (wins/losses/ties + points) so
 *     standings stay fresh immediately, via {@link computeTeamRecordDeltas}
 *  3. accumulate player season stats, when the caller supplies them
 *
 * Idempotent: a game already `completed` is skipped, making retries and
 * concurrent completion safe (same guard the live path always used).
 */
export async function recordGameResult(
  deps: RecordGameResultDeps,
  input: RecordGameResultInput
): Promise<RecordGameResultOutcome> {
  const existing = await deps.gameStore.getStatus(input.gameId);
  if (!existing) return { recorded: false, reason: 'not_found' };
  if (existing.status === 'completed') return { recorded: false, reason: 'already_completed' };

  const claimed = await deps.gameStore.markCompleted(
    input.gameId,
    input.finalScore,
    input.extraGameFields
  );
  if (!claimed) return { recorded: false, reason: 'already_completed' };
  // A playoff game counts in the bracket only: its box score stays in the game's plays.
  if (existing.playoffRound != null) return { recorded: true };

  const [homeDelta, awayDelta] = computeTeamRecordDeltas(
    input.finalScore,
    input.homeTeamId,
    input.awayTeamId
  );
  await deps.recordStore.applyTeamRecordDelta(input.seasonId, homeDelta);
  await deps.recordStore.applyTeamRecordDelta(input.seasonId, awayDelta);

  await applyPlayerSeasonUpdates(deps, input);

  return { recorded: true };
}

async function applyPlayerSeasonUpdates(
  deps: RecordGameResultDeps,
  input: RecordGameResultInput
): Promise<void> {
  const playerUpdates = input.playerSeasonUpdates;
  if (!playerUpdates || playerUpdates.length === 0) return;

  // Bump gamesPlayed once per unique player who appeared in the game.
  const uniquePlayerIds = new Set(playerUpdates.map((u) => u.playerId));
  for (const playerId of uniquePlayerIds) {
    await deps.playerStatsStore.incrementGamesPlayed(playerId, input.seasonId);
  }

  // Add each player's real stat totals (skip empty increment sets).
  for (const update of playerUpdates) {
    if (Object.keys(update.updates).length === 0) continue;
    await deps.playerStatsStore.addSeasonStats(update.playerId, input.seasonId, update.updates);
  }
}
