import type { SketchKey, SketchNamed } from '@endzone/shared/types/playSketch';
import type { PlayOutcome, SimulationPlayer } from '@endzone/shared/types/simulation';

export interface SketchRandom {
  next(): number;
}

/** A place in a line-up: `dx` yards from the line (negative is the backfield), `dy` from the middle. */
export interface Slot {
  role: string;
  dx: number;
  dy: number;
}

export interface Placed {
  slot: Slot;
  player: SimulationPlayer;
  /** Line-up spot in sketch coordinates */
  x: number;
  y: number;
}

export type SketchOutcome = Pick<
  PlayOutcome,
  | 'result'
  | 'yardsGained'
  | 'airYards'
  | 'runSide'
  | 'passSide'
  | 'returnYards'
  | 'primaryPlayerId'
  | 'secondaryPlayerId'
  | 'defensivePlayerId'
  | 'isScoring'
>;

/** What the offense's movement leaves for the defense to react to. */
export interface OffenseMotion {
  keys: Map<string, SketchKey[]>;
  ball: SketchKey[];
  air: [number, number] | null;
  hotId: string | null;
  named: SketchNamed[];
  endT: number;
  /** Where the ball ends: the tackle, the landing spot or the takeaway */
  end: { x: number; y: number };
  /** The spot of a catch, an incompletion or an interception */
  catchSpot: { x: number; y: number; t: number } | null;
  /** The quarterback, for the pass rush */
  passerId: string | null;
  kind: 'run' | 'pass' | 'sack' | 'incomplete' | 'interception';
}
