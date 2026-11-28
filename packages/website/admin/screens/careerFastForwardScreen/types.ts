import type { AdminCareer } from '@endzone/league/services/fastForward/listCareers/types';
import type { FastForwardStep } from '@endzone/league/services/fastForward/types';

export interface CareerFastForwardScreenProps {
  career: AdminCareer;
  /** This admin holds the career's mark, from a run left on another page */
  runningHere: boolean;
  teamNames: Record<string, string>;
}

/** `steeredGames`: set on the step that ends a scenario run */
export type DoneStep = FastForwardStep & { done: boolean; steeredGames?: number };
