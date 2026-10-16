import type { PlayPath } from '@endzone/shared/types/playPath';

import { decisiveKickOf, type PlayAftermath } from './decisiveKick';
import { scoresAfterEach } from './playScores';
import { withQuarterEnd } from './quarterEnd';
import type {
  FieldHighlight,
  LiveFollowUpPlay,
  LivePlay,
  SimulationSpeed,
  SnapLines,
} from './types';

/** How long the field replays each highlight before the next play is snapped. */
export const HIGHLIGHT_REPLAY_MS = 2800;

/** The field replays the last play's highlights before the next snap, but not when simulating. */
export function replayPause(speed: SimulationSpeed, highlights: FieldHighlight[]): number {
  return speed === 'instant' ? 0 : highlights.length * HIGHLIGHT_REPLAY_MS;
}

const SCRIMMAGE = new Set(['run', 'pass', 'screen', 'draw', 'play_action', 'qb_sneak']);

// A server that sends no path yet: the ball carried from the snap to where it stopped.
function pathOf(play: LivePlay): PlayPath | undefined {
  if (play.path) return play.path;
  if (play.path === null || !SCRIMMAGE.has(play.playType)) return undefined;
  const to = play.yardLine + play.yardsGained;
  return { segments: [{ kind: 'ground', from: play.yardLine, to, team: 'offense' }] };
}

const KICKS = new Set(['field_goal', 'punt']);

function snapOf(play: LivePlay): SnapLines {
  const firstDown = KICKS.has(play.playType) ? null : Math.min(100, play.yardLine + play.distance);
  return { lineOfScrimmage: play.yardLine, firstDownMarker: firstDown };
}

/**
 * The highlights a live play brings to the field, in the order they happened: the play's own,
 * with the path the ball took on a scrimmage play, then a good try or a kickoff run back; and the
 * end of the quarter when the play ran its clock out.
 */
export function fieldHighlightsOf(
  play: LivePlay,
  followUps: LiveFollowUpPlay[],
  after?: PlayAftermath
): FieldHighlight[] {
  const highlights: FieldHighlight[] = [];
  const scores = after ? scoresAfterEach(play, followUps, after) : [];
  const offenseIsHome = play.offense === 'home';
  if (play.highlight) {
    const path = pathOf(play);
    const score = scores[0];
    const decisive = after && score ? decisiveKickOf(play, score, followUps, after) : null;
    const takeaway = play.isTurnover && play.scoringTeam === undefined;
    const madeBy =
      play.scoringTeam ?? (takeaway ? (offenseIsHome ? 'away' : 'home') : play.offense);
    highlights.push({
      ...play.highlight,
      quarter: play.quarter,
      offenseIsHome,
      teamIsHome: madeBy === 'home',
      ...(path ? { path } : {}),
      ...(play.isSack ? { isSack: true } : {}),
      ...(decisive ? { decisive } : {}),
      snap: snapOf(play),
      ...(score ? { score } : {}),
    });
  }
  followUps.forEach((followUp, index) => {
    if (!followUp.highlight) return;
    const kick = followUp.path?.segments[0];
    const score = scores[index + 1];
    highlights.push({
      ...followUp.highlight,
      quarter: followUp.quarter ?? play.quarter,
      offenseIsHome: followUp.team === 'home',
      teamIsHome: (followUp.scoringTeam ?? followUp.team) === 'home',
      ...(followUp.path ? { path: followUp.path } : {}),
      ...(kick ? { snap: { lineOfScrimmage: kick.from, firstDownMarker: null } } : {}),
      ...(score ? { score } : {}),
    });
  });
  if (!after) return highlights;
  const lastInQuarter = followUps.reduce(
    (last, followUp, index) =>
      (followUp.quarter ?? play.quarter) === play.quarter ? index + 1 : last,
    0
  );
  return withQuarterEnd(highlights, play, after, scores[lastInQuarter]);
}
