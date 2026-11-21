import type { PlaySketch, SketchPlayer } from '@endzone/shared/types/playSketch';

import type { SketchColors } from './drawSketch';

import type { SketchRun } from '@game/lib/gamePlay/playSketch/sketchTiming';

export interface FieldPlayersProps {
  sketch: PlaySketch;
  attacksRight: boolean;
  /** How the play runs; null shows its end */
  run: SketchRun | null;
  /** Changes with each showing, so the same play can run again */
  playKey: string;
  /** The play has run and rests at its end until the next snap */
  resting: boolean;
  colors: SketchColors;
  offenseTeamName: string;
  defenseTeamName: string;
}

export interface PlayerTipProps {
  player: SketchPlayer;
  teamName: string;
  /** Where the player stands, in pixels inside the field */
  left: number;
  top: number;
}
