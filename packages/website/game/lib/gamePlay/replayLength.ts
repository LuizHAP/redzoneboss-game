import { DETAILED_MS } from './playSketch/sketchTiming';
import type { FieldHighlight, SimulationSpeed } from './types';

/** How long the field replays a highlight before the next one, or the next snap. */
export const HIGHLIGHT_REPLAY_MS = 2000;
/** A play with no highlight goes by quickly, with its badge */
export const ROUTINE_REPLAY_MS = 1200;
/** A routine play is played faster when it must, so its ball stops in time for the badge */
export const ROUTINE_STOP_MS = 900;

/** A kick that ties or takes the lead late keeps the field longer, for its longer flight */
export const DECISIVE_REPLAY_MS = 2800;

const KICK_FORMATIONS = new Set(['kickoff', 'punt', 'field_goal']);

/** At detailed a kick drawn with its players keeps the field for its whole line-up. */
export function replayMsOf(highlight: FieldHighlight, speed?: SimulationSpeed): number {
  if (speed === 'detailed' && highlight.sketch && KICK_FORMATIONS.has(highlight.sketch.formation)) {
    return DETAILED_MS;
  }
  if (highlight.kind === 'routine') return ROUTINE_REPLAY_MS;
  return highlight.decisive ? DECISIVE_REPLAY_MS : HIGHLIGHT_REPLAY_MS;
}

/** The field replays the last play's highlights before the next snap, but not when simulating. */
export function replayPause(speed: SimulationSpeed, highlights: FieldHighlight[]): number {
  return speed === 'instant'
    ? 0
    : highlights.reduce((total, highlight) => total + replayMsOf(highlight, speed), 0);
}
