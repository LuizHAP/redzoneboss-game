import type { PathSegment } from '@endzone/shared/types/playPath';

import { fieldGoalSceneOf, isFieldGoal } from './fieldGoalScene';
import { attacksRight } from './fieldOrientation';
import { CATCH_MS, KICK_AIR_MS, PASS_AIR_MS, SETUP_MS, groundMs } from './replayTimeline';
import type { ReplayScene, SceneSegment, TeamSide } from './replayTypes';
import { runCut } from './runCut';
import { sceneMarksOf } from './sceneMarks';
import { withBigWord } from './sceneWords';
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

function durationOf(segment: PathSegment): number {
  if (segment.kind === 'air') return PASS_AIR_MS;
  if (segment.kind === 'kick') return KICK_AIR_MS;
  return groundMs(segment.to - segment.from);
}

function arcOf(segment: PathSegment): number {
  if (segment.kind === 'air') return passArc(segment.to - segment.from);
  return segment.kind === 'kick' ? KICK_ARC : 0;
}

/** Where a segment runs on the field: a run cuts to its side, the rest go up the middle. */
function placeOf(segment: PathSegment, first: boolean): Pick<SceneSegment, 'from' | 'to' | 'bend'> {
  if (first && segment.kind === 'ground' && segment.side) return runCut(segment, segment.side);
  return { from: { yard: segment.from, lane: MIDDLE }, to: { yard: segment.to, lane: MIDDLE } };
}

/** The highlight's path laid out in time: the setup, each segment, a beat at each catch. */
function timedSegments(highlight: FieldHighlight, sideOf: (team: PathSegment['team']) => TeamSide) {
  let clock = highlight.isSack === true ? SACK_START_MS : SETUP_MS;
  return (highlight.path?.segments ?? []).map((segment, i, all): SceneSegment => {
    if (segment.kind === 'ground' && i > 0 && all[i - 1]!.kind !== 'ground') clock += CATCH_MS;
    const start = clock;
    clock += durationOf(segment);
    const place = placeOf(segment, i === 0);
    return {
      kind: segment.kind,
      ...place,
      team: sideOf(segment.team),
      start,
      end: clock,
      arc: arcOf(segment),
      width: place.bend ? RUN_WIDTH : WIDTHS[segment.kind],
    };
  });
}

/** A play's own scene: its path, its marks and its badge. */
function playSceneOf(highlight: FieldHighlight, path: PathSegment[]): ReplayScene {
  const sideOf = (team: PathSegment['team']): TeamSide =>
    (team === 'offense') === highlight.offenseIsHome ? 'home' : 'away';
  const segments = timedSegments(highlight, sideOf);
  const madeBy: TeamSide = highlight.teamIsHome ? 'home' : 'away';
  return {
    attacksRight: attacksRight(highlight.offenseIsHome, highlight.quarter),
    segments,
    marks: sceneMarksOf(highlight, path, segments, sideOf('defense')),
    stop: segments.at(-1)?.end ?? SETUP_MS,
    badge:
      highlight.kind === 'end_of_quarter'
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

/** Everything the field draws to replay a highlight, and when. */
export function replaySceneOf(highlight: FieldHighlight): ReplayScene {
  const path = highlight.path?.segments ?? [];
  const kick = path.find(({ kind }) => kind === 'kick');
  const scene =
    isFieldGoal(highlight) && kick
      ? fieldGoalSceneOf(highlight, kick)
      : playSceneOf(highlight, path);
  return withBigWord(scene, highlight);
}
