/**
 * Game lifecycle effects: initialize the game on mount and log once the coin
 * toss ceremony is ready to display.
 */

import type { CeremonyPhase } from '@endzone/shared/types/ceremony';
import * as React from 'react';

import type { TeamInfo } from '@game/lib/gamePlay/types';

export interface UseGameLifecycleParams {
  gameId: string;
  homeTeam: TeamInfo;
  awayTeam: TeamInfo;
  userTeamId: string | null;
  isLoading: boolean;
  isPlaying: boolean;
  ceremonyPhase: CeremonyPhase;
  initializeGame: (
    gameId: string,
    homeTeam: TeamInfo,
    awayTeam: TeamInfo,
    userTeamId: string | null
  ) => void;
}

export function useGameLifecycle({
  gameId,
  homeTeam,
  awayTeam,
  userTeamId,
  isLoading,
  isPlaying,
  ceremonyPhase,
  initializeGame,
}: UseGameLifecycleParams): void {
  // Initialize game on mount
  React.useEffect(() => {
    initializeGame(gameId, homeTeam, awayTeam, userTeamId);
  }, [gameId, homeTeam, awayTeam, userTeamId, initializeGame]);

  // Auto-start coin toss after game is initialized
  React.useEffect(() => {
    // Show coin toss modal automatically when ceremonyPhase is 'coin_toss'
    // gameState may be null initially (will be created after coin toss)
    if (!isLoading && ceremonyPhase === 'coin_toss' && !isPlaying) {
      // Small delay to let UI render
      const timer = setTimeout(() => {
        console.log('[LiveGameBroadcast] Coin toss ready - modal should be visible');
      }, 100);
      return () => clearTimeout(timer);
    }
    return undefined;
  }, [isLoading, ceremonyPhase, isPlaying]);
}
