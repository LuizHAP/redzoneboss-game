import type { PathSegment } from '@endzone/shared/types/playPath';

import { fieldGoalSceneOf, isFieldGoal } from './fieldGoalScene';
import { attacksRight } from './fieldOrientation';
import { withBounce } from './incompleteBounce';
import { ROUTINE_STOP_MS } from './replayLength';
import {
  CATCH_MS,
  KICK_AIR_MS,
  PASS_AIR_MS,
  SETUP_MS,
  catchRunMs,
  groundMs,
} from './replayTimeline';
import type { ReplayScene, SceneSegment, TeamSide } from './replayTypes';
import { runCut } from './runCut';
import { sceneMarksOf } from './sceneMarks';
import { withBigWord } from './sceneWords';
import { squeezed } from './squeezeScene';
import type { FieldHighlight } from './types';

const MIDDLE = 0.5;
const KICK_ARC = 0.6;
const WIDTHS = { air: 3, kick: 3, ground: 4 } as const;
const RUN_WIDTH = 5;
/** A sack waits a beat for the rush to get home */
const SACK_START_MS = 300;

/** A pass climbs from 22% of the field's height on a short throw to 32% on a deep one. */
function passArc(yards: number): number {
  return 0.22 + 0.1 * Math.min(1, Math.abs(yards) / 40);
}

function durationOf(segment: PathSegment, before: PathSegment | undefined): number {
  if (segment.kind === 'air') return PASS_AIR_MS;
  if (segment.kind === 'kick') return KICK_AIR_MS;
  const yards = segment.to - segment.from;
  return before?.kind === 'air' ? catchRunMs(yards) : groundMs(yards);
}

function arcOf(segment: PathSegment): number {
  if (segment.kind === 'air') return passArc(segment.to - segment.from);
  return segment.kind === 'kick' ? KICK_ARC : 0;
}

/** The lane a pass lands in, from the offense's left sideline (0) to its right (1) */
const AIR_LANE = { left: 0.28, middle: MIDDLE, right: 0.72 } as const;

function laneAfter(segment: PathSegment | undefined): number {
  return segment?.kind === 'air' && segment.side ? AIR_LANE[segment.side] : MIDDLE;
}

/**
 * Where a segment runs on the field: a run cuts to its side, a pass flies to its side, what comes
 * after a catch runs on from where it landed, the rest go up the middle.
 */
function placeOf(
  segment: PathSegment,
  before: PathSegment | undefined
): Pick<SceneSegment, 'from' | 'to' | 'bend'> {
  if (!before && segment.kind === 'ground' && segment.side) return runCut(segment, segment.side);
  if (segment.kind === 'air' && segment.side) {
    return {
      from: { yard: segment.from, lane: MIDDLE },
      to: { yard: segment.to, lane: AIR_LANE[segment.side] },
    };
  }
  const lane = segment.kind === 'ground' ? laneAfter(before) : MIDDLE;
  return { from: { yard: segment.from, lane }, to: { yard: segment.to, lane } };
}

/** The highlight's path laid out in time: the setup, each segment, a beat at each catch. */
function timedSegments(
  highlight: FieldHighlight,
  path: PathSegment[],
  sideOf: (team: PathSegment['team']) => TeamSide
) {
  let clock = highlight.isSack === true ? SACK_START_MS : SETUP_MS;
  return path.map((segment, i, all): SceneSegment => {
    if (segment.kind === 'ground' && i > 0 && all[i - 1]!.kind !== 'ground') clock += CATCH_MS;
    const start = clock;
    clock += durationOf(segment, all[i - 1]);
    const place = placeOf(segment, all[i - 1]);
    return {
      kind: segment.kind,
      ...place,
      team: sideOf(segment.team),
      start,
      end: clock,
      arc: arcOf(segment),
      // A ball that didn't move leaves no trail
      width: segment.from === segment.to ? 0 : place.bend ? RUN_WIDTH : WIDTHS[segment.kind],
    };
  });
}

/** A play's own scene: its path, its marks and its badge. */
function playSceneOf(highlight: FieldHighlight, path: PathSegment[]): ReplayScene {
  const sideOf = (team: PathSegment['team']): TeamSide =>
    (team === 'offense') === highlight.offenseIsHome ? 'home' : 'away';
  const segments = withBounce(timedSegments(highlight, path, sideOf), path);
  const madeBy: TeamSide = highlight.teamIsHome ? 'home' : 'away';
  const { routine } = highlight;
  return {
    attacksRight: attacksRight(highlight.offenseIsHome, highlight.quarter),
    segments,
    marks: sceneMarksOf(highlight, path, segments, sideOf('defense')),
    stop: segments.at(-1)?.end ?? SETUP_MS,
    badge: routine
      ? { label: '', parts: routine.badge, team: routine.team, withAbbreviation: false }
      : highlight.kind === 'end_of_quarter' || highlight.kind === 'final'
        ? null
        : {
            label: highlight.label,
            team: highlight.kind === 'sack' ? sideOf('defense') : madeBy,
            withAbbreviation: true,
          },
    dimBall: path.at(-1)?.caught === false,
    lights: [],
    word: null,
  };
}

/** A routine play with no path: the ball still on its line, under its badge. */
function stillAtLine({ snap }: FieldHighlight): PathSegment[] {
  if (!snap) return [];
  const line = snap.lineOfScrimmage;
  return [{ kind: 'ground', from: line, to: line, team: 'offense' }];
}

/** A routine play: its scene with no big word, faster when its ball would stop late. */
function routineSceneOf(scene: ReplayScene): ReplayScene {
  const quick =
    scene.stop > ROUTINE_STOP_MS ? squeezed(scene, ROUTINE_STOP_MS / scene.stop) : scene;
  return { ...quick, word: null };
}

/** Everything the field draws to replay a highlight or a routine play, and when. */
export function replaySceneOf(highlight: FieldHighlight): ReplayScene {
  const path = highlight.path?.segments ?? (highlight.routine ? stillAtLine(highlight) : []);
  const kick = path.find(({ kind }) => kind === 'kick');
  const scene =
    isFieldGoal(highlight) && kick
      ? fieldGoalSceneOf(highlight, kick)
      : playSceneOf(highlight, path);
  return highlight.routine ? routineSceneOf(scene) : withBigWord(scene, highlight);
}
