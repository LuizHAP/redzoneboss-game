import type { HubPlayoffChoices } from '@endzone/shared/types/hub';

/** What the Central does for a team out of the playoffs: simulate the rest, or watch. */
export interface PlayoffCardActions {
  onSimulateRest: () => void;
  onWatch: () => void;
  onRetry: () => void;
  isSimulating: boolean;
  progress: string;
  failure: string | null;
}

export interface PlayoffChoicesActionProps extends PlayoffCardActions {
  choices: HubPlayoffChoices;
  /** The round-by-round advance is running. */
  isAdvancing: boolean;
}
