/**
 * Container hook for the live game screen: bundles the GamePlay context read,
 * per-screen UI state, lifecycle effects, keyboard shortcuts, and the post-game
 * advance flow into one view model so liveGameBroadcast.tsx stays composition.
 */

import { useRouter } from 'next/navigation';
import * as React from 'react';

import { useBroadcastUiState } from './useBroadcastUiState';
import { useGameLifecycle } from './useGameLifecycle';
import { useGameSlices } from './useGameSlices';
import { usePostGameAdvance } from './usePostGameAdvance';

import type { LiveGameBroadcastProps } from '@game/components/liveGameUi/types';
import { useCoinTossCeremony } from '@game/hooks/useCoinTossCeremony/useCoinTossCeremony';
import { useFieldReplay } from '@game/hooks/useFieldReplay/useFieldReplay';
import { useGameFinishedEvent } from '@game/hooks/useGameFinishedEvent/useGameFinishedEvent';
import { useGameKeyboardShortcuts } from '@game/hooks/useGameKeyboardShortcuts/useGameKeyboardShortcuts';
import type { GameInitialization, TeamInfo } from '@game/lib/gamePlay/types';
import { gamePaths } from '@game/navigation/gamePaths';

export function useLiveGameBroadcast({
  gameId,
  homeTeam,
  awayTeam,
  userTeamId,
  initialization,
}: LiveGameBroadcastProps) {
  const router = useRouter();
  const game = useGameSlices();
  const { gameState, isPlaying, isPaused, isLoading, isAwaitingDecision, ceremonyPhase } = game;
  const { pauseGame, resumeGame, submitDecision } = game;

  // useGameLifecycle declares this as void-returning; game.initializeGame is async.
  // It must keep one identity: useGameLifecycle re-initializes whenever it changes.
  const { initializeGame } = game;
  const initializeGameVoid = React.useCallback(
    (
      gameId: string,
      homeTeam: TeamInfo,
      awayTeam: TeamInfo,
      userTeamId: string | null,
      initialization: GameInitialization
    ) => {
      void initializeGame(gameId, homeTeam, awayTeam, userTeamId, initialization);
    },
    [initializeGame]
  );

  const replay = useFieldReplay(game, homeTeam.id);
  const ui = useBroadcastUiState({
    summaryReady: replay.summaryReady,
    isPaused,
    resumeGame,
    submitDecision,
  });

  useGameLifecycle({
    gameId,
    homeTeam,
    awayTeam,
    userTeamId,
    initialization,
    isLoading,
    isPlaying,
    ceremonyPhase,
    initializeGame: initializeGameVoid,
  });

  useCoinTossCeremony({
    ceremonyPhase,
    coinTossResult: game.coinTossResult,
    homeTeamId: homeTeam.id,
    userTeamId,
    handleCoinTossChoices: game.handleCoinTossChoices,
    proceedToKickoff: game.proceedToKickoff,
    proceedToGamePlay: game.proceedToGamePlay,
  });

  useGameFinishedEvent({
    gameId,
    isOver: gameState?.phase === 'game_over',
    openedFinished: game.openedFinished,
  });

  const goToDashboard = React.useCallback(() => {
    router.push(gamePaths.dashboard);
  }, [router]);

  const { isAdvancing, advanceMessage, handleViewStatusComplete } = usePostGameAdvance({
    week: initialization.currentWeek,
    goToDashboard,
    setHasViewedStatus: ui.setHasViewedStatus,
    openedFinished: game.openedFinished,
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
    showPauseModal: ui.showPauseModal,
    pendingPauseModal: ui.pendingPauseModal,
    setShowPauseModal: ui.setShowPauseModal,
    setPendingPauseModal: ui.setPendingPauseModal,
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
    replay,
    isHomePossession,
    currentTeam,
    isAdvancing,
    advanceMessage,
    handleViewStatusComplete,
    goToDashboard,
  };
}
