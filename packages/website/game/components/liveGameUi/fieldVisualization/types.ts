import type { HighlightSequence } from '@game/lib/gamePlay/replayTypes';
import type { TeamInfo } from '@game/lib/gamePlay/types';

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
  className?: string;
}
