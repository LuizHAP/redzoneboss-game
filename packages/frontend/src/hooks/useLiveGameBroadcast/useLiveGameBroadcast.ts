/**
 * Container hook for the live game screen: bundles the GamePlay context read,
 * per-screen UI state, lifecycle effects, keyboard shortcuts, and the post-game
 * advance flow into one view model so liveGameBroadcast.tsx stays composition.
 */

import { useNavigate } from '@tanstack/react-router';
import * as React from 'react';

import { useBroadcastUiState } from './useBroadcastUiState';
import { useGameLifecycle } from './useGameLifecycle';
import { useGameSlices } from './useGameSlices';
import { usePostGameAdvance } from './usePostGameAdvance';

import type { LiveGameBroadcastProps } from '@/components/liveGameUi/types';
import { useGameKeyboardShortcuts } from '@/hooks/useGameKeyboardShortcuts/useGameKeyboardShortcuts';
import type { TeamInfo } from '@/lib/gamePlay/types';

export function useLiveGameBroadcast({
  gameId,
  homeTeam,
  awayTeam,
  userTeamId,
}: LiveGameBroadcastProps) {
  const navigate = useNavigate();
  const game = useGameSlices();
  const { gameState, isPlaying, isPaused, isLoading, isAwaitingDecision, ceremonyPhase } = game;
  const { pauseGame, resumeGame, submitDecision } = game;

  // useGameLifecycle declares this as void-returning; game.initializeGame is async.
  // It must keep one identity: useGameLifecycle re-initializes whenever it changes.
  const { initializeGame } = game;
  const initializeGameVoid = React.useCallback(
    (gameId: string, homeTeam: TeamInfo, awayTeam: TeamInfo, userTeamId: string | null) => {
      void initializeGame(gameId, homeTeam, awayTeam, userTeamId);
    },
    [initializeGame]
  );

  const ui = useBroadcastUiState({
    gameState,
    isPlaying,
    isPaused,
    pauseGame,
    resumeGame,
    submitDecision,
  });

  useGameLifecycle({
    gameId,
    homeTeam,
    awayTeam,
    userTeamId,
    isLoading,
    isPlaying,
    ceremonyPhase,
    initializeGame: initializeGameVoid,
  });

  const goToDashboard = React.useCallback(() => {
    void navigate({ to: '/dashboard' });
  }, [navigate]);

  const { isAdvancing, advanceMessage, handleViewStatusComplete } = usePostGameAdvance({
    gameId,
    gameState,
    homeTeamStats: game.homeTeamStats,
    awayTeamStats: game.awayTeamStats,
    plays: game.plays,
    goToDashboard,
    setHasViewedStatus: ui.setHasViewedStatus,
  });

  useGameKeyboardShortcuts({
    isPlaying,
    isPaused,
    isLoading,
    isAwaitingDecision,
    pauseGame,
    resumeGame,
    submitDecision,
    tacticalPrompt: game.tacticalPrompt,
    aiDecisionMaker: game.aiDecisionMaker,
    startGame: game.startGame,
    playNextPlay: game.playNextPlay,
    showPauseModal: ui.showPauseModal,
    pendingPauseModal: ui.pendingPauseModal,
    setShowPauseModal: ui.setShowPauseModal,
    setPendingPauseModal: ui.setPendingPauseModal,
    setIsMuted: ui.setIsMuted,
    toggleFullscreen: ui.toggleFullscreen,
  });

  // For tactical decisions show the user's team (only the user decides);
  // otherwise show the team with possession.
  const isHomePossession = gameState?.possession?.isHome ?? true;
  const showHome = isAwaitingDecision ? userTeamId === homeTeam?.id : isHomePossession;
  const currentTeam = showHome ? homeTeam : awayTeam;

  return {
    game,
    ui,
    isHomePossession,
    currentTeam,
    isAdvancing,
    advanceMessage,
    handleViewStatusComplete,
    goToDashboard,
  };
}
