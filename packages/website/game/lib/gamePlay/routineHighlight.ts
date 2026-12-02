import type { PlayPath } from '@endzone/shared/types/playPath';

import { routineBadgeOfFollowUp, routineBadgeOfPlay } from './routineBadge';
import type { FieldHighlight, LiveFollowUpPlay, LivePlay, Score, SnapLines } from './types';

/** An extra point is snapped from the 15, a two-point try from the 2 */
const EXTRA_POINT_LINE = 85;
const TWO_POINT_LINE = 98;

/** A snap with no highlight, replayed quickly with its badge; none for a kneel or a spike. */
export function routineReplayOfPlay(
  play: LivePlay,
  path: PlayPath | undefined,
  snap: SnapLines,
  score: Score | undefined
): FieldHighlight | null {
  const routine = routineBadgeOfPlay(play);
  if (!routine) return null;
  const offenseIsHome = play.offense === 'home';
  return {
    kind: 'routine',
    label: '',
    quarter: play.quarter,
    offenseIsHome,
    teamIsHome: offenseIsHome,
    ...(path ? { path } : {}),
    ...(play.isSack ? { isSack: true } : {}),
    snap,
    ...(score ? { score } : {}),
    routine,
    caption: { description: play.description, offense: play.offense },
  };
}

/** The follow-up's players, its type and the mark that keeps Replay on the snap before it. */
export function followUpSketchOf(
  followUp: LiveFollowUpPlay
): Pick<FieldHighlight, 'sketch' | 'playType' | 'followUp'> {
  return followUp.sketch
    ? { sketch: followUp.sketch, playType: followUp.playType, followUp: true }
    : {};
}

function lineOf(followUp: LiveFollowUpPlay): number | undefined {
  if (followUp.playType === 'extra_point') return EXTRA_POINT_LINE;
  if (followUp.playType === 'two_point_conversion') return TWO_POINT_LINE;
  return followUp.path?.segments[0]?.from;
}

/** A try or a kickoff with no highlight, replayed quickly with its badge. */
export function routineReplayOfFollowUp(
  followUp: LiveFollowUpPlay,
  quarter: number,
  score: Score | undefined
): FieldHighlight | null {
  const routine = routineBadgeOfFollowUp(followUp);
  if (!routine) return null;
  const line = lineOf(followUp);
  const offenseIsHome = followUp.team === 'home';
  return {
    kind: 'routine',
    label: '',
    quarter,
    offenseIsHome,
    teamIsHome: offenseIsHome,
    ...(followUp.path ? { path: followUp.path } : {}),
    ...followUpSketchOf(followUp),
    ...(line === undefined ? {} : { snap: { lineOfScrimmage: line, firstDownMarker: null } }),
    ...(score ? { score } : {}),
    routine,
    caption: { description: followUp.description, offense: followUp.team },
  };
}
