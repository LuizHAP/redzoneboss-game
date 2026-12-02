/**
 * `[t, x, y]`: `t` from 0 (line-up) to 1 (end); `x` in yards from the offense's goal line, -10 to
 * 110; `y` in yards from the offense's left sideline, 0 to 53.3.
 */
export type SketchKey = [number, number, number];

export type SketchFormation =
  | 'shotgun'
  | 'singleback'
  | 'i_form'
  | 'under_center'
  | 'kickoff'
  | 'punt'
  | 'field_goal';

export type SketchAlignment =
  | 'base'
  | 'nickel'
  | 'kickoff_return'
  | 'punt_return'
  | 'field_goal_block';

export type SketchRole =
  | 'passer'
  | 'carrier'
  | 'receiver'
  | 'tackler'
  | 'sacker'
  | 'interceptor'
  | 'kicker'
  | 'punter'
  | 'returner'
  | 'rusher';

export interface SketchPlayer {
  id: string;
  number: number;
  name: string;
  position: string;
  overall: number;
  side: 'offense' | 'defense';
  keys: SketchKey[];
  /** Drawn as a route while he runs it */
  route: boolean;
}

export interface SketchNamed {
  id: string;
  role: SketchRole;
  /** The moment his label appears */
  from: number;
}

/** A run or a pass as the server decided it, laid out for the field to draw. */
export interface PlaySketch {
  formation: SketchFormation;
  alignment: SketchAlignment;
  players: SketchPlayer[];
  ball: SketchKey[];
  /** The moments a pass leaves the passer and arrives */
  air: [number, number] | null;
  /** The player whose route or run the play used */
  hotId: string | null;
  named: SketchNamed[];
  /** The moment the play is over: the tackle, the incompletion, the end zone */
  endT: number;
}
