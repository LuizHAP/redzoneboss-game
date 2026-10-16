import type { SimulationEvent } from '@endzone/shared/types/simulation';

import type { PlayCaption } from './types';

/** The newest play of the log as the caption reads it; none for a play with no team. */
export function captionOfLastPlay(
  events: SimulationEvent[],
  homeTeamId: string
): PlayCaption | null {
  const last = events.at(-1);
  const offenseId = last?.details.offenseTeamId;
  if (!last || typeof offenseId !== 'string') return null;
  return { description: last.description, offense: offenseId === homeTeamId ? 'home' : 'away' };
}
