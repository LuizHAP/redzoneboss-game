import type { PlayPath } from '@endzone/shared/types/playPath';

import { decisiveKickOf, type PlayAftermath } from './decisiveKick';
import { scoresAfterEach } from './playScores';
import { withQuarterEnd } from './quarterEnd';
import { followUpSketchOf, routineReplayOfFollowUp, routineReplayOfPlay } from './routineHighlight';
import type { FieldHighlight, LiveFollowUpPlay, LivePlay, Score, SnapLines } from './types';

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

/** A try or a kickoff on the field: a highlight in full, else quickly with its badge. */
export function followUpReplayOf(
  followUp: LiveFollowUpPlay,
  quarter: number,
  score: Score | undefined
): FieldHighlight | null {
  if (!followUp.highlight) return routineReplayOfFollowUp(followUp, quarter, score);
  const kick = followUp.path?.segments[0];
  return {
    ...followUp.highlight,
    quarter,
    offenseIsHome: followUp.team === 'home',
    teamIsHome: (followUp.scoringTeam ?? followUp.team) === 'home',
    ...(followUp.path ? { path: followUp.path } : {}),
    ...followUpSketchOf(followUp),
    ...(kick ? { snap: { lineOfScrimmage: kick.from, firstDownMarker: null } } : {}),
    ...(score ? { score } : {}),
    caption: { description: followUp.description, offense: followUp.team },
  };
}

/**
 * The replays a live play brings to the field, in the order they happened: the play's own, with
 * the path the ball took, then each try and kickoff; a highlight in full, any other play quickly
 * with its badge; and the end of the quarter when the play ran its clock out.
 */
export function fieldHighlightsOf(
  play: LivePlay,
  followUps: LiveFollowUpPlay[],
  after?: PlayAftermath
): FieldHighlight[] {
  const highlights: FieldHighlight[] = [];
  const scores = after ? scoresAfterEach(play, followUps, after) : [];
  const offenseIsHome = play.offense === 'home';
  const path = pathOf(play);
  if (!play.highlight) {
    const routine = routineReplayOfPlay(play, path, snapOf(play), scores[0]);
    if (routine) {
      highlights.push({
        ...routine,
        playType: play.playType,
        ...(play.sketch ? { sketch: play.sketch } : {}),
      });
    }
  } else {
    const score = scores[0];
    const decisive = after && score ? decisiveKickOf(play, score, followUps, after) : null;
    const takeaway =
      play.isTurnover &&
      play.scoringTeam === undefined &&
      play.highlight.kind !== 'turnover_on_downs';
    const madeBy =
      play.scoringTeam ?? (takeaway ? (offenseIsHome ? 'away' : 'home') : play.offense);
    highlights.push({
      ...play.highlight,
      quarter: play.quarter,
      offenseIsHome,
      teamIsHome: madeBy === 'home',
      ...(path ? { path } : {}),
      ...(play.sketch ? { sketch: play.sketch } : {}),
      playType: play.playType,
      ...(play.isSack ? { isSack: true } : {}),
      ...(decisive ? { decisive } : {}),
      snap: snapOf(play),
      ...(score ? { score } : {}),
      caption: { description: play.description, offense: play.offense },
    });
  }
  followUps.forEach((followUp, index) => {
    const replay = followUpReplayOf(followUp, followUp.quarter ?? play.quarter, scores[index + 1]);
    if (replay) highlights.push(replay);
  });
  if (!after) return highlights;
  const lastInQuarter = followUps.reduce(
    (last, followUp, index) =>
      (followUp.quarter ?? play.quarter) === play.quarter ? index + 1 : last,
    0
  );
  return withQuarterEnd(highlights, play, after, scores[lastInQuarter]);
}
