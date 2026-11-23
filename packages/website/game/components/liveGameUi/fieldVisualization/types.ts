import type { SketchRun } from '@game/lib/gamePlay/playSketch/sketchTiming';
import type { HighlightSequence } from '@game/lib/gamePlay/replayTypes';
import type { FieldHighlight, SimulationSpeed, TeamInfo } from '@game/lib/gamePlay/types';

export interface FieldVisualizationProps {
  /** The offense's own yard line before the next snap (0 its goal line, 100 the other) */
  lineOfScrimmage: number;
  /** The first-down marker, in the same yard lines */
  firstDownMarker: number;
  homeTeam: TeamInfo | null;
  awayTeam: TeamInfo | null;
  isHomePossession: boolean;
  quarter: number;
  /** Where the field is in the last play's replays, held by the page around it */
  sequence: HighlightSequence;
  /** The game's speed, which sets how long a play with players runs */
  speed?: SimulationSpeed;
  /** A replay of the last play the coach asked for; null while none runs */
  replayRun?: SketchRun | null;
  /** Counts the replays, so asking again starts over */
  replayCount?: number;
  /** The play a replay draws: the last one with players, even when another is on the field */
  replayHighlight?: FieldHighlight | null;
  className?: string;
}
