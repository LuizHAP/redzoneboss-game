/**
 * GamePlayProvider — the composing root of the split-context architecture.
 *
 * Calls `useGameEngine()` once, slices its flat state into the four data
 * slices declared in `types.ts`, and nests the five slice providers built in
 * Plan 04-03 so each publishes exactly one slice.
 *
 * DIVERGENCE from the `auth.tsx` / `franchise.tsx` convention — read before
 * "simplifying" this file:
 * Those providers build their context value with an inline object spread on
 * every render, which is fine because their state changes a handful of times
 * per session. This provider instead derives every slice through `useMemo`.
 * That is the entire performance mechanism of Phase 4. The engine holds ONE
 * `useState` (see `engineState.ts`), so a per-play update produces a brand new
 * state object; without these `useMemo` calls every slice value would be a new
 * reference on every play and all five contexts would notify all their
 * consumers — reproducing the monolith this phase exists to dismantle
 * (04-BASELINE.md measured ~53-61 renders/minute at "Fast" speed). With them,
 * a live-state-only update rebuilds only the live and plays slice objects;
 * the static, ui and actions references survive untouched, so their consumers
 * are not notified.
 *
 * The slice providers themselves are deliberate pass-throughs — memoization
 * lives here and only here (see `createContextFactory.tsx`). Reference
 * equality of any slice is therefore a readable property of the dependency
 * arrays below.
 *
 * Shape note: this component takes only `children`, matching the monolithic
 * `GamePlayProvider` it replaces. Game state is initialized internally and
 * driven by `initializeGame`, which a consumer calls from an effect.
 */

import { useMemo, type ReactElement, type ReactNode } from 'react';

import { GameActionsProvider } from './gameActionsContext';
import { GameLiveStateProvider } from './gameLiveStateContext';
import { GamePlaysProvider } from './gamePlaysContext';
import { GameStaticProvider } from './gameStaticContext';
import { GameUiStateProvider } from './gameUiStateContext';
import type { GameStaticState, GameLiveState, GamePlaysState, GameUiState } from './types';
import { useGameEngine } from './useGameEngine';

/** Props for {@link GamePlayProvider}. */
export interface GamePlayProviderProps {
  children: ReactNode;
}

/**
 * Provides all five gameplay context slices to the tree below it.
 *
 * Drop-in replacement for the monolithic provider: same no-props shape, same
 * single mount point.
 */
export function GamePlayProvider({ children }: GamePlayProviderProps): ReactElement {
  const { state, actions } = useGameEngine();

  const {
    gameId,
    homeTeam,
    awayTeam,
    userTeamId,
    backgroundGames,
    currentWeek,
    openedFinished,
    gameState,
    homeTeamStats,
    awayTeamStats,
    playerStats,
    lastPlayOutcome,
    fieldHighlights,
    aggressiveness,
    plays,
    isPlaying,
    isPaused,
    isAwaitingDecision,
    tacticalPrompt,
    speed,
    isLoading,
    error,
    playError,
    ceremonyPhase,
    coinTossResult,
    kickoffResult,
    isSimulatingInstantly,
    aiDecisionMaker,
    pendingTacticalDecision,
  } = state;

  // Slice 1 — set once per game. Stable across every play.
  const staticValue = useMemo<GameStaticState>(
    () => ({
      gameId,
      homeTeam,
      awayTeam,
      userTeamId,
      backgroundGames,
      currentWeek,
      openedFinished,
    }),
    [gameId, homeTeam, awayTeam, userTeamId, backgroundGames, currentWeek, openedFinished]
  );

  // Slice 2 — rebuilt every play, by design. This is the churn the other
  // slices are being insulated from.
  const liveValue = useMemo<GameLiveState>(
    () => ({
      gameState,
      homeTeamStats,
      awayTeamStats,
      playerStats,
      lastPlayOutcome,
      fieldHighlights,
      aggressiveness,
    }),
    [
      gameState,
      homeTeamStats,
      awayTeamStats,
      playerStats,
      lastPlayOutcome,
      fieldHighlights,
      aggressiveness,
    ]
  );

  // Slice 3 — the growing play log, isolated so score/stats consumers do not
  // re-render when only commentary changes.
  const playsValue = useMemo<GamePlaysState>(() => ({ plays }), [plays]);

  // Slice 4 — user interaction and phase transitions, not per-play data.
  const uiValue = useMemo<GameUiState>(
    () => ({
      isPlaying,
      isPaused,
      isAwaitingDecision,
      tacticalPrompt,
      speed,
      isLoading,
      error,
      playError,
      ceremonyPhase,
      coinTossResult,
      kickoffResult,
      isSimulatingInstantly,
      aiDecisionMaker,
      // `pendingTacticalDecision` is optional and the tsconfig sets
      // `exactOptionalPropertyTypes`, so the key must be absent rather than
      // present-and-undefined. Spread it conditionally.
      ...(pendingTacticalDecision !== undefined ? { pendingTacticalDecision } : {}),
    }),
    [
      isPlaying,
      isPaused,
      isAwaitingDecision,
      tacticalPrompt,
      speed,
      isLoading,
      error,
      playError,
      ceremonyPhase,
      coinTossResult,
      kickoffResult,
      isSimulatingInstantly,
      aiDecisionMaker,
      pendingTacticalDecision,
    ]
  );

  // Slice 5 — `actions` is already memoized on its 13 useCallbacks inside
  // useGameEngine, so it is passed straight through. Wrapping it in another
  // useMemo here would add a dependency array without adding stability.
  return (
    <GameStaticProvider value={staticValue}>
      <GameActionsProvider value={actions}>
        <GameUiStateProvider value={uiValue}>
          <GameLiveStateProvider value={liveValue}>
            <GamePlaysProvider value={playsValue}>{children}</GamePlaysProvider>
          </GameLiveStateProvider>
        </GameUiStateProvider>
      </GameActionsProvider>
    </GameStaticProvider>
  );
}
