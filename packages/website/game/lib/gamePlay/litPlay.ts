import type { SimulationEvent } from '@endzone/shared/types/simulation';

import type { PlayCaption } from './types';

const isSnap = ({ details }: SimulationEvent) =>
  typeof details.down === 'number' && details.down > 0;

/**
 * Where the play on the field sits in the log: the newest row of the last play, its snap and its
 * follow-ups, that reads as the caption; -1 when none does.
 */
export function litPlayIndex(events: SimulationEvent[], caption: PlayCaption | null): number {
  if (caption === null) return -1;
  for (let i = events.length - 1; i >= 0; i--) {
    if (events[i]!.description === caption.description) return i;
    if (isSnap(events[i]!)) break;
  }
  return -1;
}
