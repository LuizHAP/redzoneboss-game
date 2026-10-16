import type { HighlightSequence } from './replayTypes';

/** What the field draws: its side, the line of scrimmage and the first down, whose ball. */
export interface FieldLines {
  quarter: number;
  /** The offense's own yard line (0 its goal line, 100 the other), as the first down */
  lineOfScrimmage: number;
  firstDownMarker: number | null;
  isHomePossession: boolean;
}

/**
 * The field under a replay: the replayed play's lines and side while it replays, the next play's
 * once the last highlight rests, and under a highlight with no snap of its own, the quarter's end.
 */
export function replayedField(
  next: FieldLines,
  { highlight, resting }: HighlightSequence
): FieldLines {
  const snap = resting ? undefined : highlight?.snap;
  if (!highlight || !snap) return next;
  return {
    quarter: highlight.quarter,
    lineOfScrimmage: snap.lineOfScrimmage,
    firstDownMarker: snap.firstDownMarker,
    isHomePossession: highlight.offenseIsHome,
  };
}
