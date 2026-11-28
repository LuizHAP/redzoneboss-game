import type { Dispatch, MutableRefObject, SetStateAction } from 'react';

import type { GameEngineState } from './engineState';
import type { BackendPlayResult, executeBackendPlay } from './executeBackendPlay';

// The next snap, asked for while the previous one still replays (contracts/prefetch.md).
export interface PrefetchedSnap {
  snap: number | null;
  result: Promise<BackendPlayResult>;
}

export interface EnginePlayContext {
  setState: Dispatch<SetStateAction<GameEngineState>>;
  stateRef: MutableRefObject<GameEngineState>;
  playIntervalRef: MutableRefObject<NodeJS.Timeout | null>;
  playCountRef: MutableRefObject<number>;
  snapRef: MutableRefObject<number | null>;
  prefetchRef?: MutableRefObject<PrefetchedSnap | null>;
  resyncRef?: MutableRefObject<boolean>;
  /** Test seam only. Defaults to the real backend call. */
  executeBackendPlay?: typeof executeBackendPlay;
}
