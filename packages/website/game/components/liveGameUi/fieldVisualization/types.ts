import type { FieldHighlight, TeamInfo } from '@game/lib/gamePlay/types';

export interface FieldVisualizationProps {
  /** The offense's own yard line before the next snap (0 its goal line, 100 the other) */
  lineOfScrimmage: number;
  /** The first-down marker, in the same yard lines */
  firstDownMarker: number;
  homeTeam: TeamInfo | null;
  awayTeam: TeamInfo | null;
  isHomePossession: boolean;
  down: number;
  distance: number;
  quarter: number;
  /** The last play's highlights, replayed over the field */
  highlights?: FieldHighlight[];
  className?: string;
}
