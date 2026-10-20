import type { KickoffResult } from '@endzone/engine/kickoff/kickoff';
import type { PathSegment, PlayPath } from '@endzone/shared/types/playPath';
import type { PlayOutcome } from '@endzone/shared/types/simulation';

export interface PlayPathInput {
  playType: string;
  result: string;
  /** The offense's own yard line before the snap */
  yardLine: number;
  yardsGained: number;
  isScoring: boolean;
  outcome?: Pick<PlayOutcome, 'airYards' | 'runSide' | 'kickYards' | 'missSide'>;
  kickYards?: number;
  returnYards?: number;
}

const PASSES = new Set(['pass', 'screen', 'play_action']);
const RUNS = new Set(['run', 'draw', 'qb_sneak']);
/** The holder sets the ball 7 yards behind the line; the goalposts stand on the end line */
const HOLD_BACK = 7;
const END_LINE = 110;
const KICKOFF_SPOT = 35;
/** Where the design starts a play behind the line: the quarterback's drop, the handoff, the punter */
const QB_DROP = 6;
const HANDOFF = 5;
const SACK_DROP = 4;
const PUNTER_BACK = 13;
const EXTRA_POINT_LINE = 85;
const TWO_POINT_LINE = 98;

const onField = (yardLine: number) => Math.min(END_LINE, Math.max(-10, yardLine));

function segment(
  kind: PathSegment['kind'],
  from: number,
  to: number,
  extra: Partial<PathSegment> = {}
): PathSegment {
  return { kind, from: onField(from), to: onField(to), team: 'offense', ...extra };
}

/** Where the ball starts moving: a sack where the quarterback went down from, never past half the loss */
function startOf({ playType, result, yardLine, yardsGained }: PlayPathInput): number {
  if (result === 'sack') return yardLine - Math.min(SACK_DROP, Math.floor(-yardsGained / 2));
  if (playType === 'qb_sneak') return yardLine;
  return yardLine - (RUNS.has(playType) ? HANDOFF : QB_DROP);
}

function passPath(input: PlayPathInput): PathSegment[] {
  const { yardLine, yardsGained, result, isScoring } = input;
  const air = input.outcome?.airYards ?? yardsGained;
  const catchSpot = yardLine + air;
  const thrown = startOf(input);
  if (result === 'incomplete') return [segment('air', thrown, catchSpot, { caught: false })];
  if (result === 'interception') {
    // The defense takes the ball where the pass was thrown from, or runs it back for a score
    const returnTo = isScoring ? -5 : yardLine;
    return [
      segment('air', thrown, catchSpot),
      segment('ground', catchSpot, returnTo, { team: 'defense' }),
    ];
  }
  const end = yardLine + yardsGained;
  return end === catchSpot
    ? [segment('air', thrown, catchSpot)]
    : [segment('air', thrown, catchSpot), segment('ground', catchSpot, end)];
}

function kickPath(from: number, landing: number, returnYards: number): PathSegment[] {
  const kick = segment('kick', from, landing);
  return returnYards > 0
    ? [kick, segment('ground', landing, landing - returnYards, { team: 'defense' })]
    : [kick];
}

/** The path of a snap, or null when the ball didn't move (a kneel, a spike, a run stopped at the line) */
export function playPathOf(input: PlayPathInput): PlayPath | null {
  const { playType, yardLine, yardsGained } = input;
  if (PASSES.has(playType) && input.outcome?.airYards !== undefined) {
    return { segments: passPath(input) };
  }
  if (PASSES.has(playType) || RUNS.has(playType)) {
    if (yardsGained === 0) return null;
    const side = input.outcome?.runSide;
    return {
      segments: [segment('ground', startOf(input), yardLine + yardsGained, side ? { side } : {})],
    };
  }
  if (playType === 'punt' && input.kickYards !== undefined) {
    const landing = yardLine + input.kickYards;
    return { segments: kickPath(yardLine - PUNTER_BACK, landing, input.returnYards ?? 0) };
  }
  if (playType === 'field_goal') {
    const side = input.outcome?.missSide;
    return { segments: [segment('kick', yardLine - HOLD_BACK, END_LINE, side ? { side } : {})] };
  }
  return null;
}

/**
 * A kickoff from the kicking team's 35, in the kicking team's own yard lines. The engine's return
 * yards are the line the receiving team starts on, so the return runs to that line.
 */
export function kickoffPathOf(
  kickoff: Pick<
    KickoffResult,
    'kickDistance' | 'isTouchback' | 'isReturnTouchdown' | 'startingYardLine'
  >
): PlayPath {
  const landing = KICKOFF_SPOT + kickoff.kickDistance;
  const kick = segment('kick', KICKOFF_SPOT, landing);
  if (kickoff.isTouchback) return { segments: [kick] };
  const end = kickoff.isReturnTouchdown ? 0 : 100 - kickoff.startingYardLine;
  return { segments: [kick, segment('ground', landing, end, { team: 'defense' })] };
}

/** An extra point, snapped from the 15 as the NFL has since 2015: from the hold to the goalposts */
export function extraPointPathOf(missSide?: PlayOutcome['missSide']): PlayPath {
  const hold = EXTRA_POINT_LINE - HOLD_BACK;
  return { segments: [segment('kick', hold, END_LINE, missSide ? { side: missSide } : {})] };
}

/**
 * A two-point try from the 2: a good one carried across the goal line. The engine decides only
 * whether it got in, so a failed one draws nothing.
 */
export function twoPointPathOf(good: boolean): PlayPath | null {
  return good ? { segments: [segment('ground', TWO_POINT_LINE, 100)] } : null;
}
