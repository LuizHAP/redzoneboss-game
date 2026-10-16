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

const onField = (yardLine: number) => Math.min(END_LINE, Math.max(-10, yardLine));

function segment(
  kind: PathSegment['kind'],
  from: number,
  to: number,
  extra: Partial<PathSegment> = {}
): PathSegment {
  return { kind, from: onField(from), to: onField(to), team: 'offense', ...extra };
}

function passPath(input: PlayPathInput): PathSegment[] {
  const { yardLine, yardsGained, result, isScoring } = input;
  const air = input.outcome?.airYards ?? yardsGained;
  const catchSpot = yardLine + air;
  if (result === 'incomplete') return [segment('air', yardLine, catchSpot, { caught: false })];
  if (result === 'interception') {
    // The defense takes the ball where the pass was thrown from, or runs it back for a score
    const returnTo = isScoring ? -5 : yardLine;
    return [
      segment('air', yardLine, catchSpot),
      segment('ground', catchSpot, returnTo, { team: 'defense' }),
    ];
  }
  const end = yardLine + yardsGained;
  return end === catchSpot
    ? [segment('air', yardLine, catchSpot)]
    : [segment('air', yardLine, catchSpot), segment('ground', catchSpot, end)];
}

function kickPath(yardLine: number, kickYards: number, returnYards: number): PathSegment[] {
  const landing = yardLine + kickYards;
  const kick = segment('kick', yardLine, landing);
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
      segments: [segment('ground', yardLine, yardLine + yardsGained, side ? { side } : {})],
    };
  }
  if (playType === 'punt' && input.kickYards !== undefined) {
    return { segments: kickPath(yardLine, input.kickYards, input.returnYards ?? 0) };
  }
  if (playType === 'field_goal') {
    const side = input.outcome?.missSide;
    return { segments: [segment('kick', yardLine - HOLD_BACK, END_LINE, side ? { side } : {})] };
  }
  return null;
}

/** A kickoff from the kicking team's 35, in the kicking team's own yard lines */
export function kickoffPathOf(kickDistance: number, returnYards: number, isTouchback: boolean) {
  return { segments: kickPath(35, kickDistance, isTouchback ? 0 : returnYards) };
}
