import type { FieldHighlight, SimulationSpeed } from './types';

/** How long the field replays a highlight before the next one, or the next snap. */
export const HIGHLIGHT_REPLAY_MS = 2800;
/** A play with no highlight goes by quickly, with its badge */
export const ROUTINE_REPLAY_MS = 1200;
/** A routine play is played faster when it must, so its ball stops in time for the badge */
export const ROUTINE_STOP_MS = 900;

export function replayMsOf(highlight: FieldHighlight): number {
  return highlight.kind === 'routine' ? ROUTINE_REPLAY_MS : HIGHLIGHT_REPLAY_MS;
}

/** The field replays the last play's highlights before the next snap, but not when simulating. */
export function replayPause(speed: SimulationSpeed, highlights: FieldHighlight[]): number {
  return speed === 'instant'
    ? 0
    : highlights.reduce((total, highlight) => total + replayMsOf(highlight), 0);
}
