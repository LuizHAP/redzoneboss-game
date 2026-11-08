import type { PathSegment } from '@endzone/shared/types/playPath';

import { attacksRight } from './fieldOrientation';
import type { FieldSpot, ReplayScene, SceneBadge, TeamSide } from './replayTypes';
import type { FieldHighlight } from './types';

/** The holder sets the ball 7 yards behind the line */
const HOLD_BACK = 7;
const SNAP = { start: 150, end: 330 };
/** A kick that decides the game hangs a little longer and higher, and lights the posts brighter */
const KICK = { start: 400, end: 1250, arc: 0.55, glow: 0.22, fade: 600 };
const DECISIVE_KICK = { start: 400, end: 1350, arc: 0.58, glow: 0.45, fade: 900 };
/** An extra point is a shorter kick: lower and quicker */
const EXTRA_POINT_KICK = { start: 400, end: 1100, arc: 0.45, glow: 0.22, fade: 600 };
const MIDDLE = 0.5;
/** Past the uprights, which stand 44–56% of the way across the field */
const WIDE = { left: 0.36, right: 0.64 } as const;

/** A kick at the posts: a field goal, or an extra point */
export function isFieldGoal({ kind, routine }: FieldHighlight): boolean {
  return kind === 'field_goal' || kind === 'missed_field_goal' || routine?.posts !== undefined;
}

/** A field goal's distance: from the holder's spot to the goalposts on the end line. */
export function fieldGoalYards(kick: PathSegment): number {
  return Math.round(kick.to - kick.from);
}

/** A blocked kick goes no farther than the line, low and quick */
const BLOCKED_KICK = { start: 400, end: 800, arc: 0.18, glow: 0.22, fade: 600 };

function missBadge(side: PathSegment['side']): SceneBadge {
  const wide = side === 'left' || side === 'right' ? ` · WIDE ${side.toUpperCase()}` : '';
  return { label: `NO GOOD${wide}`, team: null, withAbbreviation: false };
}

/**
 * A field goal: the snap back to the holder, the kick with a spark, a high arc turning end over
 * end; through the posts with an amber ring and the end zone lit, or outside the upright on the
 * side it missed, with an X.
 */
export function fieldGoalSceneOf(highlight: FieldHighlight, kick: PathSegment): ReplayScene {
  const { routine } = highlight;
  const good = routine?.posts ? routine.posts === 'good' : highlight.kind === 'field_goal';
  const kicker: TeamSide = highlight.offenseIsHome ? 'home' : 'away';
  const holder: FieldSpot = { yard: kick.from, lane: MIDDLE };
  const wide = kick.side === 'left' || kick.side === 'right' ? WIDE[kick.side] : MIDDLE;
  const posts: FieldSpot = { yard: kick.to, lane: good || kick.blocked === true ? MIDDLE : wide };
  const snap = { yard: kick.from + HOLD_BACK, lane: MIDDLE };
  const flight =
    kick.blocked === true
      ? BLOCKED_KICK
      : routine?.posts
        ? EXTRA_POINT_KICK
        : highlight.decisive !== undefined
          ? DECISIVE_KICK
          : KICK;
  const { start, end } = flight;

  return {
    attacksRight: attacksRight(highlight.offenseIsHome, highlight.quarter),
    segments: [
      { kind: 'ground', from: snap, to: holder, team: kicker, ...SNAP, arc: 0, width: 4 },
      {
        kind: 'kick',
        from: holder,
        to: posts,
        team: kicker,
        start,
        end,
        arc: flight.arc,
        width: 3,
      },
    ],
    marks: [
      { kind: 'rays', at: holder, time: start, team: kicker },
      { kind: good ? 'posts' : 'x', at: posts, time: end, team: null },
    ],
    stop: end,
    badge: routine
      ? { label: '', parts: routine.badge, team: routine.team, withAbbreviation: false }
      : good
        ? { label: `FG GOOD · ${fieldGoalYards(kick)} YDS`, team: kicker, withAbbreviation: false }
        : kick.blocked === true
          ? { label: 'BLOCKED', team: null, withAbbreviation: false }
          : missBadge(kick.side),
    dimBall: !good,
    lights: good
      ? [
          {
            endZone: 'attacked',
            color: '#fbbf24',
            start: end,
            opacity: flight.glow,
            fade: flight.fade,
            rest: 0.2,
          },
        ]
      : [],
    word: null,
  };
}
