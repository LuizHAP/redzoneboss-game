/**
 * Live Game Broadcast Component
 *
 * Main container component that orchestrates all live game UI elements into a
 * broadcast-style interface. All wiring lives in useLiveGameBroadcast; this
 * file is composition only.
 */

import { BroadcastErrorState } from './broadcastErrorState/broadcastErrorState';
import { BroadcastMain } from './broadcastMain/broadcastMain';
import { BroadcastOverlays } from './broadcastOverlays/broadcastOverlays';
import type { LiveGameBroadcastProps } from './types';

import { GuidedGameOverlay } from '@game/components/guidedGame/guidedGameOverlay/guidedGameOverlay';
import { useLiveGameBroadcast } from '@game/hooks/useLiveGameBroadcast/useLiveGameBroadcast';
import { GamePlayProvider } from '@game/lib/gamePlay/gamePlayProvider';
import { GUIDED_GAME_STEPS } from '@game/lib/guidedGame/guidedGameSteps';
import { cn } from '@game/lib/utils';

/**
 * Inner component that uses the GamePlay context
 */
function LiveGameBroadcastInner(props: LiveGameBroadcastProps) {
  const { gameId, homeTeam, awayTeam, stadium, className, spectator, demo } = props;
  const {
    game,
    ui,
    replay,
    currentTeam,
    isAdvancing,
    advanceMessage,
    handleViewStatusComplete,
    goToDashboard,
    guide,
    levelNotice,
    userSide,
    aggressivenessChoice,
  } = useLiveGameBroadcast(props);

  if (game.error != null) {
    return <BroadcastErrorState error={game.error} onBack={goToDashboard} />;
  }

  return (
    <div
      className={cn('live-broadcast min-h-screen bg-broadcast-page text-broadcast-ink', className)}
      data-testid="live-game-broadcast"
    >
      <BroadcastMain
        gameId={gameId}
        homeTeam={homeTeam}
        awayTeam={awayTeam}
        gameState={game.gameState}
        isPlaying={game.isPlaying}
        isPaused={game.isPaused}
        isLoading={game.isLoading}
        speed={game.speed}
        ceremonyPhase={game.ceremonyPhase}
        coinTossResult={game.coinTossResult}
        backgroundGames={game.backgroundGames}
        currentWeek={game.currentWeek}
        sequence={replay.sequence}
        caption={replay.caption}
        plays={game.plays}
        homeTeamStats={game.homeTeamStats}
        awayTeamStats={game.awayTeamStats}
        playError={game.playError}
        aggressiveness={game.aggressiveness}
        levelNotice={levelNotice}
        onStart={game.startGame}
        onPause={game.pauseGame}
        onResume={game.resumeGame}
        onSpeedChange={game.setSimulationSpeed}
        onHoldForReplay={game.holdForReplay}
        {...(spectator
          ? {}
          : {
              onSimulateInstantly: () => {
                void game.simulateInstantly();
              },
              onOpenMenu: () => ui.openPauseMenu('button'),
            })}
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
        aggressiveness={game.aggressiveness}
        userSide={demo ? null : userSide}
        aggressivenessChoice={aggressivenessChoice}
        showGameStatus={ui.showGameStatus}
        isAdvancing={isAdvancing}
        advanceMessage={advanceMessage}
        onContinueToNextWeek={
          spectator?.onLeave ??
          (() => {
            void handleViewStatusComplete();
          })
        }
        continueLabel={
          spectator?.leaveLabel ?? (game.openedFinished ? 'Back to Central' : undefined)
        }
        finalActions={demo?.finalActions}
      />

      {guide.open && (
        <GuidedGameOverlay
          step={GUIDED_GAME_STEPS[guide.stepNumber - 1]!}
          stepNumber={guide.stepNumber}
          stepsTotal={GUIDED_GAME_STEPS.length}
          onNext={guide.next}
          onBack={guide.back}
          onSkip={guide.skip}
        />
      )}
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
