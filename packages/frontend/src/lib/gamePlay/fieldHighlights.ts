import type { FieldHighlight, LiveFollowUpPlay, LivePlay, SimulationSpeed } from './types';

/** How long the field replays each highlight before the next play is snapped. */
export const HIGHLIGHT_REPLAY_MS = 2800;

/** The field replays the last play's highlights before the next snap, but not when simulating. */
export function replayPause(speed: SimulationSpeed, highlights: FieldHighlight[]): number {
  return speed === 'instant' ? 0 : highlights.length * HIGHLIGHT_REPLAY_MS;
}

const SCRIMMAGE = new Set(['run', 'pass', 'screen', 'draw', 'play_action', 'qb_sneak']);

/**
 * The highlights a live play brings to the field, in the order they happened: the play's own,
 * with the path the ball took on a scrimmage play, then a good try or a kickoff run back.
 */
export function fieldHighlightsOf(play: LivePlay, followUps: LiveFollowUpPlay[]): FieldHighlight[] {
  const highlights: FieldHighlight[] = [];
  const offenseIsHome = play.offense === 'home';
  if (play.highlight) {
    const takeaway = play.isTurnover && play.scoringTeam === undefined;
    const madeBy =
      play.scoringTeam ?? (takeaway ? (offenseIsHome ? 'away' : 'home') : play.offense);
    highlights.push({
      ...play.highlight,
      quarter: play.quarter,
      offenseIsHome,
      teamIsHome: madeBy === 'home',
      ...(SCRIMMAGE.has(play.playType)
        ? { path: { startYardLine: play.yardLine, yardsGained: play.yardsGained } }
        : {}),
    });
  }
  for (const followUp of followUps) {
    if (!followUp.highlight) continue;
    highlights.push({
      ...followUp.highlight,
      quarter: play.quarter,
      offenseIsHome: followUp.team === 'home',
      teamIsHome: (followUp.scoringTeam ?? followUp.team) === 'home',
    });
  }
  return highlights;
}
