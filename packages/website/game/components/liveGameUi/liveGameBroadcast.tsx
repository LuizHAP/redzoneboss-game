/**
 * Live Game Broadcast Component
 *
 * Main container component that orchestrates all live game UI elements into a
 * broadcast-style interface. All wiring lives in useLiveGameBroadcast; this
 * file is composition only.
 */

import { BroadcastErrorState } from './broadcastErrorState/broadcastErrorState';
import { BroadcastHeader } from './broadcastHeader/broadcastHeader';
import { BroadcastMain } from './broadcastMain/broadcastMain';
import { BroadcastOverlays } from './broadcastOverlays/broadcastOverlays';
import type { LiveGameBroadcastProps } from './types';

import { useLiveGameBroadcast } from '@game/hooks/useLiveGameBroadcast/useLiveGameBroadcast';
import { GamePlayProvider } from '@game/lib/gamePlay/gamePlayProvider';
import { cn } from '@game/lib/utils';

/**
 * Inner component that uses the GamePlay context
 */
function LiveGameBroadcastInner(props: LiveGameBroadcastProps) {
  const { gameId, homeTeam, awayTeam, stadium, userTeamId, className } = props;
  const {
    game,
    ui,
    isHomePossession,
    currentTeam,
    isAdvancing,
    advanceMessage,
    handleViewStatusComplete,
    goToDashboard,
  } = useLiveGameBroadcast(props);

  if (game.error) {
    return <BroadcastErrorState error={game.error} onBack={goToDashboard} />;
  }

  return (
    <div
      className={cn('min-h-screen bg-gradient-to-b from-black via-zinc-900 to-black', className)}
      data-testid="live-game-broadcast"
    >
      <BroadcastHeader
        isLive={game.isPlaying && !game.isPaused}
        showField={ui.showField}
        isMuted={ui.isMuted}
        onToggleField={() => ui.setShowField(!ui.showField)}
        onToggleMute={() => ui.setIsMuted(!ui.isMuted)}
        onToggleFullscreen={ui.toggleFullscreen}
      />

      <BroadcastMain
        gameId={gameId}
        homeTeam={homeTeam}
        awayTeam={awayTeam}
        gameState={game.gameState}
        stadium={stadium}
        isHomePossession={isHomePossession}
        isPlaying={game.isPlaying}
        isPaused={game.isPaused}
        isLoading={game.isLoading}
        speed={game.speed}
        ceremonyPhase={game.ceremonyPhase}
        showField={ui.showField}
        backgroundGames={game.backgroundGames}
        currentWeek={game.currentWeek}
        fieldHighlights={game.fieldHighlights}
        playError={game.playError}
        onStart={game.startGame}
        onPause={ui.handlePauseButtonClick}
        onResume={game.resumeGame}
        onNextPlay={game.playNextPlay}
        onSpeedChange={game.setSimulationSpeed}
        onSimulateInstantly={() => {
          void game.simulateInstantly();
        }}
      />

      <BroadcastOverlays
        homeTeam={homeTeam}
        awayTeam={awayTeam}
        gameState={game.gameState}
        stadium={stadium}
        showPauseModal={ui.showPauseModal}
        onClosePauseModal={ui.closePauseModal}
        onResumeFromPauseModal={ui.resumeFromPauseModal}
        plays={game.plays}
        homeTeamStats={game.homeTeamStats}
        awayTeamStats={game.awayTeamStats}
        playerStats={game.playerStats}
        isAwaitingDecision={game.isAwaitingDecision}
        tacticalPrompt={game.tacticalPrompt}
        currentTeam={currentTeam}
        onDecision={ui.handleDecision}
        aiDecisionMaker={game.aiDecisionMaker}
        toggleAiDecisionMaker={game.toggleAiDecisionMaker}
        showGameStatus={ui.showGameStatus}
        isAdvancing={isAdvancing}
        advanceMessage={advanceMessage}
        onContinueToNextWeek={() => {
          void handleViewStatusComplete();
        }}
        continueLabel={game.openedFinished ? 'Back to Central' : undefined}
        ceremonyPhase={game.ceremonyPhase}
        userTeamId={userTeamId}
        coinTossResult={game.coinTossResult}
        kickoffResult={game.kickoffResult}
        onCoinTossChoices={game.handleCoinTossChoices}
        onProceedToKickoff={game.proceedToKickoff}
        onProceedToGamePlay={game.proceedToGamePlay}
      />
    </div>
  );
}

/**
 * Live Game Broadcast Component with Provider
 *
 * Wraps the inner component with the GamePlayProvider context.
 */
export function LiveGameBroadcast(props: LiveGameBroadcastProps) {
  return (
    <GamePlayProvider>
      <LiveGameBroadcastInner {...props} />
    </GamePlayProvider>
  );
}

export default LiveGameBroadcast;
