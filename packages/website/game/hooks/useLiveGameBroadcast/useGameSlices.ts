/**
 * Reads all five gameplay context slices and flattens them into the single
 * object shape the live game screen consumed before the split.
 *
 * This is the seam left by the atomic cutover (Plan 04-07). `LiveGameBroadcastInner`
 * legitimately needs data from every slice, so it subscribes to all five; the
 * re-render win the split exists for is realized by components that subscribe
 * to ONE slice. Migrating the leaf components off prop-drilling and onto their
 * own slice hooks is deliberately out of scope here (D-02 keeps the existing
 * prop interfaces during the cutover) — this flatten is what makes that
 * migration incremental rather than another big-bang change.
 */

import { useGameActions } from '@game/lib/gamePlay/gameActionsContext';
import { useGameLiveState } from '@game/lib/gamePlay/gameLiveStateContext';
import { useGamePlays } from '@game/lib/gamePlay/gamePlaysContext';
import { useGameStatic } from '@game/lib/gamePlay/gameStaticContext';
import { useGameUiState } from '@game/lib/gamePlay/gameUiStateContext';
import type {
  GameStaticState,
  GameLiveState,
  GamePlaysState,
  GameUiState,
  GameActionsValue,
} from '@game/lib/gamePlay/types';

export type GameSlices = GameStaticState &
  GameLiveState &
  GamePlaysState &
  GameUiState &
  GameActionsValue;

export function useGameSlices(): GameSlices {
  const staticSlice = useGameStatic();
  const liveSlice = useGameLiveState();
  const playsSlice = useGamePlays();
  const uiSlice = useGameUiState();
  const actions = useGameActions();

  return { ...staticSlice, ...liveSlice, ...playsSlice, ...uiSlice, ...actions };
}
