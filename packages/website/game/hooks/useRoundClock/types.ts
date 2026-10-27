import type { WatchedRound, WatchedScore } from '@endzone/league/services/watchGame/types';

export type RoundSpeed = 0.5 | 1 | 2;

/** Why the round screen cannot show a round: the season ended, or the watch was refused. */
export type RoundClosed = { kind: 'seasonComplete' } | { kind: 'refused'; message: string };

export interface UseRoundClockParams {
  week: number;
}

export interface UseRoundClockResult {
  round: WatchedRound | null;
  /** Every score shown so far, newest first. */
  feed: WatchedScore[];
  /** The games that scored in the last tick or skip. */
  justScored: string[];
  closed: RoundClosed | null;
  speed: RoundSpeed;
  setSpeed: (speed: RoundSpeed) => void;
  paused: boolean;
  setPaused: (paused: boolean) => void;
  failure: string | null;
  retry: () => void;
  skipToEnd: () => Promise<void>;
  /** A skip to the end is on its way to the server. */
  skipping: boolean;
  /** Advances past the finished round and opens the next one. */
  watchNextRound: () => Promise<void>;
  /** The next round is being opened. */
  openingNext: boolean;
}
