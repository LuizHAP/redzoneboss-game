import type { GameFinalScore, TeamRecordDelta } from './types';

/**
 * The single source of truth for turning a final score into both teams' season
 * record deltas (wins/losses/ties + points for/against). Pure and deterministic.
 *
 * Replaces the three divergent copies that previously lived in the instant-sim
 * path, the live/worker finalization path, and the full-season recalc.
 *
 * @returns `[homeDelta, awayDelta]`.
 */
export function computeTeamRecordDeltas(
  finalScore: GameFinalScore,
  homeTeamId: string,
  awayTeamId: string
): [TeamRecordDelta, TeamRecordDelta] {
  const homeWon = finalScore.home > finalScore.away;
  const awayWon = finalScore.away > finalScore.home;
  const tie = finalScore.home === finalScore.away;

  const homeDelta: TeamRecordDelta = {
    teamId: homeTeamId,
    wins: homeWon ? 1 : 0,
    losses: awayWon ? 1 : 0,
    ties: tie ? 1 : 0,
    pointsFor: finalScore.home,
    pointsAgainst: finalScore.away,
  };

  const awayDelta: TeamRecordDelta = {
    teamId: awayTeamId,
    wins: awayWon ? 1 : 0,
    losses: homeWon ? 1 : 0,
    ties: tie ? 1 : 0,
    pointsFor: finalScore.away,
    pointsAgainst: finalScore.home,
  };

  return [homeDelta, awayDelta];
}
