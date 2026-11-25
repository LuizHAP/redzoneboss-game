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
  outcome?: Pick<
    PlayOutcome,
    'airYards' | 'runSide' | 'kickYards' | 'missSide' | 'passSide' | 'returnYards'
  >;
  kickYards?: number;
  returnYards?: number;
  /** A field goal the defense got a hand on at the line */
  blocked?: boolean;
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

/**
 * The defense's run with the ball after a takeaway or a recovered blocked kick: the engine's return
 * yards, or to the end zone on a score. A path from before the engine ran returns back has none.
 */
function returnBack(from: number, input: PlayPathInput): PathSegment[] {
  const run = input.outcome?.returnYards;
  if (input.isScoring) return [segment('ground', from, -5, { team: 'defense' })];
  if (run === undefined || run <= 0) return [];
  return [segment('ground', from, from - run, { team: 'defense' })];
}

function passPath(input: PlayPathInput): PathSegment[] {
  const { yardLine, yardsGained, result, isScoring } = input;
  const air = input.outcome?.airYards ?? yardsGained;
  const catchSpot = yardLine + air;
  const thrown = startOf(input);
  const side = input.outcome?.passSide;
  const flight = side ? { side } : {};
  if (result === 'incomplete') {
    return [segment('air', thrown, catchSpot, { caught: false, ...flight })];
  }
  if (result === 'interception') {
    if (input.outcome?.returnYards === undefined && !isScoring) {
      // Before the engine ran returns back, the defense took the ball where the pass was thrown from
      const taken =
        catchSpot >= 100
          ? []
          : [segment('ground', catchSpot, yardLine, { team: 'defense' as const })];
      return [segment('air', thrown, catchSpot, flight), ...taken];
    }
    return [segment('air', thrown, catchSpot, flight), ...returnBack(catchSpot, input)];
  }
  const end = yardLine + yardsGained;
  const flown = segment('air', thrown, catchSpot, flight);
  const carried = end === catchSpot ? [flown] : [flown, segment('ground', catchSpot, end)];
  return result === 'fumble_lost' ? [...carried, ...returnBack(end, input)] : carried;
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
    const end = yardLine + yardsGained;
    const carried = segment('ground', startOf(input), end, side ? { side } : {});
    return {
      segments: input.result === 'fumble_lost' ? [carried, ...returnBack(end, input)] : [carried],
    };
  }
  if (playType === 'punt' && input.kickYards !== undefined) {
    const landing = yardLine + input.kickYards;
    return { segments: kickPath(yardLine - PUNTER_BACK, landing, input.returnYards ?? 0) };
  }
  if (playType === 'field_goal') {
    if (input.blocked === true) {
      return {
        segments: [segment('kick', yardLine - HOLD_BACK, yardLine, { blocked: true })],
      };
    }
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

/**
 * An extra point, snapped from the 15 as the NFL has since 2015: from the hold to the goalposts,
 * or only to the line when it is blocked
 */
export function extraPointPathOf({
  missSide,
  blocked,
}: { missSide?: PlayOutcome['missSide']; blocked?: boolean } = {}): PlayPath {
  const hold = EXTRA_POINT_LINE - HOLD_BACK;
  if (blocked === true) {
    return { segments: [segment('kick', hold, EXTRA_POINT_LINE, { blocked: true })] };
  }
  return { segments: [segment('kick', hold, END_LINE, missSide ? { side: missSide } : {})] };
}

/**
 * A two-point try from the 2: a good one carried across the goal line. The engine decides only
 * whether it got in, so a failed one draws nothing.
 */
export function twoPointPathOf(good: boolean): PlayPath | null {
  return good ? { segments: [segment('ground', TWO_POINT_LINE, 100)] } : null;
}
