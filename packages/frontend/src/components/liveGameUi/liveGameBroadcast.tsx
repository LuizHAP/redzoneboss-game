/**
 * Live Game Broadcast Component
 *
 * Main container component that orchestrates all live game UI elements
 * into a broadcast-style interface.
 */

import { useNavigate } from '@tanstack/react-router';
import { Tv, Volume2, VolumeX, Maximize2, BarChart3, Eye, EyeOff } from 'lucide-react';
import * as React from 'react';

import { CoinTossModal } from './coinTossModal/coinTossModal';
import { FieldVisualization } from './fieldVisualization';
import { KickoffModal } from './kickoffModal/kickoffModal';
import { PauseModal } from './pauseModal/pauseModal';
import { ScoreDisplay } from './scoreDisplay';
import { GameControls } from './tacticalPrompts';
import { WeekScoreboard } from './weekScoreboard/weekScoreboard';

import { Button } from '@/components/ui/button/button';
import { useGamePlay, GamePlayProvider, type TeamInfo } from '@/lib/gamePlay';
import { cn } from '@/lib/utils';

interface LiveGameBroadcastProps {
  /** Game ID */
  gameId: string;
  /** Home team info */
  homeTeam: TeamInfo;
  /** Away team info */
  awayTeam: TeamInfo;
  /** Stadium info */
  stadium?: { id: string; name: string; city: string } | null;
  /** User's team ID (to determine which team the user controls) */
  userTeamId: string | null;
  /** Optional back URL */
  backUrl?: string;
  /** Optional className */
  className?: string;
}

/**
 * Inner component that uses the GamePlay context
 */
function LiveGameBroadcastInner({
  gameId,
  homeTeam,
  awayTeam,
  stadium,
  userTeamId,
  className,
}: LiveGameBroadcastProps) {
  const navigate = useNavigate();
  const {
    gameState,
    plays,
    homeTeamStats,
    awayTeamStats,
    playerStats,
    isPlaying,
    isPaused,
    isLoading,
    isAwaitingDecision,
    tacticalPrompt,
    speed,
    error,
    ceremonyPhase,
    coinTossResult,
    kickoffResult,
    backgroundGames,
    currentWeek,
    aiDecisionMaker,
    initializeGame,
    handleCoinTossChoices,
    startGame,
    proceedToKickoff,
    proceedToGamePlay,
    pauseGame,
    resumeGame,
    playNextPlay,
    setSimulationSpeed,
    submitDecision,
    simulateInstantly,
    toggleAiDecisionMaker,
  } = useGamePlay();

  const [isMuted, setIsMuted] = React.useState(false);
  const [showGameStatus, setShowGameStatus] = React.useState(false);
  const [hasViewedStatus, setHasViewedStatus] = React.useState(false);
  const [isAdvancing, setIsAdvancing] = React.useState(false);
  const [advanceMessage, setAdvanceMessage] = React.useState('');
  const [showPauseModal, setShowPauseModal] = React.useState(false);
  const [pendingPauseModal, setPendingPauseModal] = React.useState(false);
  const [showField, setShowField] = React.useState(false);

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

  // Detect when game is over and show status modal
  React.useEffect(() => {
    if (gameState?.phase === 'game_over' && !showGameStatus && !hasViewedStatus) {
      setShowGameStatus(true);
    }
  }, [gameState?.phase, showGameStatus, hasViewedStatus]);

  // Auto-advance to next week after viewing status
  const handleViewStatusComplete = React.useCallback(async () => {
    setIsAdvancing(true);
    setHasViewedStatus(true);

    try {
      const apiUrl = import.meta.env.VITE_API_URL || 'http://localhost:3001/api';

      // 1. Save the current game result to backend using simulate endpoint
      setAdvanceMessage('Saving game result...');
      console.log('[LiveGame] Saving game result...');
      try {
        // ✅ FIXED: Use the new save-live-result endpoint that properly saves live game data
        console.log('[LiveGame] 💾 Saving live game result using proper endpoint...');
        await fetch(`${apiUrl}/schedule/game/${gameId}/save-live-result`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            homeScore: gameState?.score.home || 0,
            awayScore: gameState?.score.away || 0,
            homeTeamStats: homeTeamStats || undefined,
            awayTeamStats: awayTeamStats || undefined,
            plays: plays || [],
          }),
        });
        console.log('[LiveGame] Game result saved');
      } catch (saveErr) {
        console.error('[LiveGame] Failed to save game:', saveErr);
      }

      // 2. Get current season to know current week
      setAdvanceMessage('Getting season info...');
      const seasonResponse = await fetch(`${apiUrl}/schedule/season/current`);
      if (!seasonResponse.ok) {
        console.error('[LiveGame] Failed to get current season');
        navigate({ to: '/dashboard' });
        return;
      }
      const seasonData = await seasonResponse.json();
      console.log('[LiveGame] Season data:', seasonData);

      // Handle both formats: direct object or wrapped in success/data
      const season = seasonData.success ? seasonData.data.season : seasonData;
      const currentWeek = season.currentWeek;
      console.log('[LiveGame] Current week:', currentWeek);

      // 3. Get all games for current week
      setAdvanceMessage('Getting week games...');
      const weekGamesResponse = await fetch(`${apiUrl}/schedule/week/${currentWeek}`);
      if (!weekGamesResponse.ok) {
        console.error('[LiveGame] Failed to get week games');
        navigate({ to: '/dashboard' });
        return;
      }
      const weekGamesData = await weekGamesResponse.json();
      console.log('[LiveGame] Week games data:', weekGamesData);

      // Handle both formats
      const weekGames = weekGamesData.success ? weekGamesData.data : weekGamesData;
      console.log('[LiveGame] Week games:', weekGames);

      // 4. Simulate all games that are not completed (excluding the current game)
      const gamesToSimulate = Array.isArray(weekGames)
        ? weekGames.filter(
            (game: { id: string; status: string }) =>
              game.status !== 'completed' && game.id !== gameId
          )
        : [];

      console.log(
        `[LiveGame] Found ${weekGames.length} total games, ${gamesToSimulate.length} to simulate`
      );

      if (gamesToSimulate.length === 0) {
        console.log('[LiveGame] No games to simulate');
      } else {
        for (let i = 0; i < gamesToSimulate.length; i++) {
          const game = gamesToSimulate[i];
          setAdvanceMessage(`Simulating remaining games (${i + 1}/${gamesToSimulate.length})...`);
          console.log(`[LiveGame] Simulating game ${game.id}...`);
          try {
            const simResponse = await fetch(`${apiUrl}/schedule/game/${game.id}/simulate`, {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
            });
            if (!simResponse.ok) {
              console.error(`[LiveGame] Failed to simulate game ${game.id}: ${simResponse.status}`);
            } else {
              console.log(`[LiveGame] Simulated game ${game.id} successfully`);
            }
          } catch (err) {
            console.error(`[LiveGame] Failed to simulate game ${game.id}:`, err);
          }
        }
      }

      // 5. Advance to next week
      setAdvanceMessage('Advancing to next week...');
      console.log('[LiveGame] Calling advance-week endpoint...');
      const advanceResponse = await fetch(`${apiUrl}/schedule/advance-week`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
      });

      console.log('[LiveGame] Advance-week response status:', advanceResponse.status);

      if (advanceResponse.ok) {
        const advanceData = await advanceResponse.json();
        console.log('[LiveGame] Advance-week response data:', advanceData);

        if (advanceData.success) {
          const newWeek = advanceData.data?.currentWeek || advanceData.data?.season?.currentWeek;
          console.log('[LiveGame] Successfully advanced to week:', newWeek);
          setAdvanceMessage(`Advanced to Week ${newWeek}!`);
        } else {
          console.error('[LiveGame] Advance-week returned error:', advanceData.message);
          setAdvanceMessage('Failed to advance week');
        }

        // Navigate back to dashboard after a short delay
        setTimeout(() => {
          navigate({ to: '/dashboard' });
        }, 1000);
      } else {
        const errorText = await advanceResponse.text();
        console.error(
          '[LiveGame] Failed to advance week. Status:',
          advanceResponse.status,
          'Error:',
          errorText
        );
        setAdvanceMessage('Error advancing week');
        // Still navigate back even if advance fails
        setTimeout(() => {
          navigate({ to: '/dashboard' });
        }, 1000);
      }
    } catch (error) {
      console.error('[LiveGame] Error in post-game flow:', error);
      navigate({ to: '/dashboard' });
    }
  }, [navigate, gameId, gameState?.score]);

  // Handle fullscreen
  const toggleFullscreen = React.useCallback(() => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen();
    } else {
      document.exitFullscreen();
    }
  }, []);

  // Wait for current play to finish before showing pause modal
  React.useEffect(() => {
    if (pendingPauseModal && isPaused && !isLoading) {
      // Safe to show modal now - game is paused and no play executing
      setShowPauseModal(true);
      setPendingPauseModal(false);
    }
  }, [pendingPauseModal, isPaused, isLoading]);

  // Auto-open pause modal when tactical decision is needed
  React.useEffect(() => {
    // Don't auto-open if AI decision maker is active
    if (isAwaitingDecision && !showPauseModal && !pendingPauseModal && !aiDecisionMaker) {
      // Tactical decision needed - request to open pause modal
      setPendingPauseModal(true);

      // Game should already be paused when awaiting decision
      // But ensure it's paused
      if (isPlaying && !isPaused) {
        pauseGame();
      }
    }
  }, [
    isAwaitingDecision,
    showPauseModal,
    pendingPauseModal,
    isPlaying,
    isPaused,
    pauseGame,
    aiDecisionMaker,
  ]);

  // Keyboard shortcuts
  React.useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // ESC key - Toggle pause modal
      if (e.key === 'Escape') {
        e.preventDefault();

        if (showPauseModal) {
          // Close modal and resume game automatically
          console.log('[LiveGame] ESC pressed - closing modal and resuming game');
          setShowPauseModal(false);
          setPendingPauseModal(false);
          if (isPaused) resumeGame();
        } else if (isPaused) {
          // Game is paused but modal is not open - show modal
          setPendingPauseModal(true);
        } else if (isPlaying) {
          // Game is playing - pause and show modal
          pauseGame();
          setPendingPauseModal(true);
        }

        return;
      }

      // Don't handle other keys if modal is open (unless it's for tactical decisions)
      if (showPauseModal && !isAwaitingDecision) return;

      // Quick select for tactical prompts
      if (isAwaitingDecision && tacticalPrompt) {
        const num = Number.parseInt(e.key);
        const option =
          num >= 1 && num <= tacticalPrompt.options.length
            ? tacticalPrompt.options[num - 1]
            : undefined;
        if (option !== undefined) {
          submitDecision(option.id);
          return;
        }
      }

      switch (e.key.toLowerCase()) {
        case ' ':
          e.preventDefault();
          if (!isPlaying) {
            startGame();
          } else if (isPaused) {
            resumeGame();
          } else {
            pauseGame();
          }
          break;
        case 'n':
          if (isPaused || !isPlaying) {
            playNextPlay();
          }
          break;
        case 'f':
          toggleFullscreen();
          break;
        case 'm':
          setIsMuted((prev) => !prev);
          break;
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [
    isPlaying,
    isPaused,
    isAwaitingDecision,
    tacticalPrompt,
    showPauseModal,
    startGame,
    pauseGame,
    resumeGame,
    playNextPlay,
    submitDecision,
    toggleFullscreen,
  ]);

  // Handle pause button click - pauses game and opens modal
  const handlePauseButtonClick = React.useCallback(() => {
    if (isPlaying && !isPaused) {
      pauseGame();
      setPendingPauseModal(true);
    }
  }, [isPlaying, isPaused, pauseGame]);

  if (error) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="error max-w-md p-6">
          <h2 className="text-lg font-bold mb-2">Error Loading Game</h2>
          <p className="text-muted-foreground">{error}</p>
          <Button variant="outline" className="mt-4" onClick={() => navigate({ to: '/dashboard' })}>
            Return to Dashboard
          </Button>
        </div>
      </div>
    );
  }

  const isHomePossession = gameState?.possession?.isHome ?? true;
  const possessionTeam = isHomePossession ? homeTeam : awayTeam;

  // For tactical decisions, always show the user's team (since only user makes decisions)
  // Otherwise show the team with possession
  const currentTeam = isAwaitingDecision
    ? userTeamId === homeTeam?.id
      ? homeTeam
      : awayTeam
    : possessionTeam;

  return (
    <div
      className={cn('min-h-screen bg-gradient-to-b from-black via-zinc-900 to-black', className)}
      data-testid="live-game-broadcast"
    >
      {/* Broadcast Header */}
      <header className="sticky top-0 z-50 bg-black/80 backdrop-blur-sm border-b border-white/10">
        <div className="container mx-auto px-4 py-3 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <div className="flex items-center gap-2 text-primary">
              <Tv className="h-5 w-5" />
              <span className="font-bold text-sm sm:text-base">ENDZONE LIVE</span>
            </div>

            {isPlaying && !isPaused && (
              <div className="flex items-center gap-2">
                <div className="w-2 h-2 rounded-full bg-red-500 animate-pulse" />
                <span className="text-xs text-red-500 font-medium">LIVE</span>
              </div>
            )}
          </div>

          <div className="flex items-center gap-2">
            <Button
              variant="ghost"
              size="icon"
              onClick={() => setShowField(!showField)}
              title={showField ? 'Hide field' : 'Show field'}
            >
              {showField ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </Button>
            <Button
              variant="ghost"
              size="icon"
              onClick={() => setIsMuted(!isMuted)}
              className="hidden sm:flex"
            >
              {isMuted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
            </Button>
            <Button
              variant="ghost"
              size="icon"
              onClick={toggleFullscreen}
              className="hidden sm:flex"
            >
              <Maximize2 className="h-4 w-4" />
            </Button>
          </div>
        </div>
      </header>

      <main className="container mx-auto px-4 py-4 sm:py-6 space-y-4 sm:space-y-6">
        {/* Score Display */}
        <ScoreDisplay
          homeTeam={homeTeam}
          awayTeam={awayTeam}
          score={gameState?.score ?? null}
          clock={gameState?.clock ?? null}
          homeTimeouts={gameState?.homeTimeouts ?? 3}
          awayTimeouts={gameState?.awayTimeouts ?? 3}
          isHomePossession={isHomePossession}
        />

        {/* Stadium Display */}
        {stadium && (
          <div className="text-center p-4 border border-white/10 rounded-lg bg-gradient-to-r from-zinc-800/50 to-zinc-900/50">
            <div className="flex items-center justify-center gap-2 text-muted-foreground">
              <div className="w-4 h-4 rounded-full bg-green-600"></div>
              <span className="text-sm font-medium">
                {stadium.name} - {stadium.city}
              </span>
            </div>
          </div>
        )}

        {/* Field Visualization - Only show after coin toss and when toggled on */}
        {ceremonyPhase === 'none' && showField && (
          <FieldVisualization
            lineOfScrimmage={gameState?.downAndDistance?.lineOfScrimmage ?? 25}
            firstDownMarker={gameState?.downAndDistance?.firstDownMarker ?? 35}
            homeTeam={homeTeam}
            awayTeam={awayTeam}
            isHomePossession={gameState?.possession?.isHome ?? true}
            down={gameState?.downAndDistance?.down ?? 1}
            distance={gameState?.downAndDistance?.distance ?? 10}
            quarter={gameState?.clock?.quarter ?? 1}
          />
        )}

        {/* Pre-game placeholder */}
        {ceremonyPhase !== 'none' && (
          <div className="relative w-full rounded-lg overflow-hidden border border-white/10 bg-gradient-to-r from-green-800 via-green-700 to-green-800">
            <div className="h-48 sm:h-56 md:h-64 lg:h-72 flex items-center justify-center">
              <div className="text-center text-white/60">
                <div className="text-4xl mb-2">🏈</div>
                <p className="text-lg font-bold">Game Starting Soon</p>
                <p className="text-sm">
                  {ceremonyPhase === 'coin_toss' && 'Coin Toss in Progress...'}
                  {(ceremonyPhase === 'kickoff_pending' || ceremonyPhase === 'kickoff_result') &&
                    'Preparing for Kickoff...'}
                </p>
              </div>
            </div>
          </div>
        )}

        {/* Game Controls */}
        <GameControls
          isPlaying={isPlaying}
          isPaused={isPaused}
          isLoading={isLoading}
          speed={speed}
          phase={gameState?.phase ?? 'pre_game'}
          ceremonyPhase={ceremonyPhase}
          onStart={startGame}
          onPause={handlePauseButtonClick}
          onResume={resumeGame}
          onNextPlay={playNextPlay}
          onSpeedChange={setSimulationSpeed}
          onSimulateInstantly={simulateInstantly}
        />

        {/* Week Scoreboard - Full Width */}
        {backgroundGames.length > 0 ? (
          <WeekScoreboard
            games={backgroundGames.map((game) => ({
              ...game,
              isUserGame: game.id === gameId,
            }))}
            currentWeek={currentWeek}
          />
        ) : (
          <div className="text-center text-sm text-muted-foreground py-4">
            {isLoading ? 'Loading other games...' : 'No other games this week'}
          </div>
        )}

        {/* Info Banner */}
        <div className="text-center p-6 border border-primary/20 rounded-lg bg-gradient-to-r from-primary/5 to-accent/5">
          <p className="text-muted-foreground">
            Press <kbd className="px-2 py-1 bg-black/40 rounded text-primary font-mono">ESC</kbd> to
            view detailed stats, play-by-play, and make tactical decisions
          </p>
        </div>

        {/* Keyboard Shortcuts Help */}
        <div className="text-center text-xs text-muted-foreground space-x-4 py-4 hidden sm:block">
          <span>
            <kbd className="px-1.5 py-0.5 bg-black/40 rounded font-mono">ESC</kbd> Details
          </span>
          <span>
            <kbd className="px-1.5 py-0.5 bg-black/40 rounded font-mono">Space</kbd> Play/Pause
          </span>
          <span>
            <kbd className="px-1.5 py-0.5 bg-black/40 rounded font-mono">N</kbd> Next Play
          </span>
          <span>
            <kbd className="px-1.5 py-0.5 bg-black/40 rounded font-mono">F</kbd> Fullscreen
          </span>
          <span>
            <kbd className="px-1.5 py-0.5 bg-black/40 rounded font-mono">M</kbd> Mute
          </span>
        </div>
      </main>

      {/* Pause Modal */}
      <PauseModal
        isOpen={showPauseModal}
        onClose={() => {
          setShowPauseModal(false);
          setPendingPauseModal(false);
        }}
        onResume={() => {
          setShowPauseModal(false);
          setPendingPauseModal(false);
          if (isPaused) resumeGame();
        }}
        plays={plays}
        homeTeam={homeTeam}
        awayTeam={awayTeam}
        homeTeamStats={homeTeamStats}
        awayTeamStats={awayTeamStats}
        playerStats={playerStats}
        isAwaitingDecision={isAwaitingDecision}
        tacticalPrompt={tacticalPrompt}
        currentTeam={currentTeam}
        gameState={gameState}
        onDecision={(optionId) => {
          submitDecision(optionId);
          setShowPauseModal(false);
        }}
        stadium={stadium ?? null}
        aiDecisionMaker={aiDecisionMaker}
        toggleAiDecisionMaker={toggleAiDecisionMaker}
      />

      {/* Tactical decisions now appear in Pause Modal (ESC key) */}
      {/* Auto-open pause modal when decision is needed - only if AI decision maker is OFF */}
      {isAwaitingDecision && tacticalPrompt && !showPauseModal && !aiDecisionMaker && (
        <div className="fixed bottom-20 left-1/2 transform -translate-x-1/2 z-40 animate-bounce">
          <div className="bg-primary/90 text-primary-foreground px-6 py-3 rounded-lg shadow-xl border-2 border-primary">
            <p className="text-sm font-medium">
              🚨 Tactical Decision Required - Press{' '}
              <kbd className="px-2 py-1 bg-white/20 rounded mx-1">ESC</kbd> to decide
            </p>
          </div>
        </div>
      )}

      {/* Show AI decision maker indicator when active */}
      {aiDecisionMaker && isAwaitingDecision && tacticalPrompt && !showPauseModal && (
        <div className="fixed bottom-20 left-1/2 transform -translate-x-1/2 z-40">
          <div className="bg-blue-500/90 text-white px-6 py-3 rounded-lg shadow-xl border-2 border-blue-400">
            <p className="text-sm font-medium flex items-center gap-2">
              <span className="animate-pulse">🤖</span>
              AI Decision Maker is choosing...
            </p>
          </div>
        </div>
      )}

      {/* Game Status Modal */}
      {showGameStatus && gameState && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-background rounded-lg shadow-lg max-w-md w-full max-h-[90vh] overflow-y-auto">
            <div className="p-6">
              <div className="flex items-center gap-2 mb-4">
                <BarChart3 className="h-5 w-5 text-primary" />
                <h3 className="text-lg font-semibold">Game Final</h3>
              </div>

              {/* Final Score */}
              <div className="text-center mb-6">
                <div className="text-3xl font-bold mb-2">
                  {gameState.score.away} - {gameState.score.home}
                </div>
                <div className="flex justify-between items-center text-sm text-muted-foreground">
                  <span>{awayTeam.abbreviation}</span>
                  <span>vs</span>
                  <span>{homeTeam.abbreviation}</span>
                </div>
              </div>

              {/* Game Statistics */}
              <div className="space-y-4 mb-6">
                <div className="grid grid-cols-2 gap-4">
                  {/* Home Team Stats */}
                  <div className="text-center p-3 rounded-lg bg-background/50">
                    <div className="text-sm font-medium text-muted-foreground mb-1">
                      {homeTeam.abbreviation}
                    </div>
                    <div className="text-xs text-muted-foreground mb-1">
                      Possessions: {homeTeamStats?.possessions || 0}
                    </div>
                    <div className="text-lg font-bold" style={{ color: homeTeam.primaryColor }}>
                      {homeTeamStats?.totalYards || 0} YDS
                    </div>
                    <div className="text-xs text-muted-foreground">
                      {homeTeamStats?.passingYards || 0} PASS / {homeTeamStats?.rushingYards || 0}{' '}
                      RUSH
                    </div>
                  </div>

                  {/* Away Team Stats */}
                  <div className="text-center p-3 rounded-lg bg-background/50">
                    <div className="text-sm font-medium text-muted-foreground mb-1">
                      {awayTeam.abbreviation}
                    </div>
                    <div className="text-xs text-muted-foreground mb-1">
                      Possessions: {awayTeamStats?.possessions || 0}
                    </div>
                    <div className="text-lg font-bold" style={{ color: awayTeam.primaryColor }}>
                      {awayTeamStats?.totalYards || 0} YDS
                    </div>
                    <div className="text-xs text-muted-foreground">
                      {awayTeamStats?.passingYards || 0} PASS / {awayTeamStats?.rushingYards || 0}{' '}
                      RUSH
                    </div>
                  </div>
                </div>

                {/* Turnovers */}
                <div className="grid grid-cols-2 gap-4">
                  <div className="text-center p-2 rounded bg-red-500/10">
                    <div className="text-sm font-medium">Turnovers</div>
                    <div className="text-lg font-bold text-red-500">
                      {homeTeamStats?.turnovers || 0} - {awayTeamStats?.turnovers || 0}
                    </div>
                  </div>
                  <div className="text-center p-2 rounded bg-green-500/10">
                    <div className="text-sm font-medium">First Downs</div>
                    <div className="text-lg font-bold text-green-500">
                      {homeTeamStats?.firstDowns || 0} - {awayTeamStats?.firstDowns || 0}
                    </div>
                  </div>
                </div>

                {/* Punts and Field Goals */}
                <div className="grid grid-cols-2 gap-4">
                  <div className="text-center p-2 rounded bg-blue-500/10">
                    <div className="text-sm font-medium">Punts</div>
                    <div className="text-lg font-bold text-blue-500">
                      {homeTeamStats?.punts || 0} - {awayTeamStats?.punts || 0}
                    </div>
                  </div>
                  <div className="text-center p-2 rounded bg-orange-500/10">
                    <div className="text-sm font-medium">Field Goals</div>
                    <div className="text-lg font-bold text-orange-500">
                      {homeTeamStats?.fieldGoalsMade || 0}/{homeTeamStats?.fieldGoalAttempts || 0} -{' '}
                      {awayTeamStats?.fieldGoalsMade || 0}/{awayTeamStats?.fieldGoalAttempts || 0}
                    </div>
                  </div>
                </div>
              </div>

              {/* Continue Button */}
              <Button
                onClick={handleViewStatusComplete}
                className="w-full"
                size="lg"
                disabled={isAdvancing}
              >
                {isAdvancing ? (
                  <span className="flex items-center gap-2">
                    <svg
                      className="animate-spin h-4 w-4"
                      xmlns="http://www.w3.org/2000/svg"
                      fill="none"
                      viewBox="0 0 24 24"
                    >
                      <circle
                        className="opacity-25"
                        cx="12"
                        cy="12"
                        r="10"
                        stroke="currentColor"
                        strokeWidth="4"
                      ></circle>
                      <path
                        className="opacity-75"
                        fill="currentColor"
                        d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                      ></path>
                    </svg>
                    {advanceMessage}
                  </span>
                ) : (
                  'Continue to Next Week'
                )}
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* Coin Toss Modal - Only show when data is ready (userTeamId can be null for spectator mode) */}
      {ceremonyPhase === 'coin_toss' && homeTeam && awayTeam && (
        <CoinTossModal
          isOpen={true}
          homeTeam={homeTeam}
          awayTeam={awayTeam}
          userTeamId={userTeamId}
          result={coinTossResult}
          onContinue={proceedToKickoff}
          onChoicesMade={handleCoinTossChoices}
        />
      )}

      {/* Kickoff Modal - Only show when data is ready */}
      {ceremonyPhase === 'kickoff_result' && homeTeam && awayTeam && (
        <KickoffModal
          isOpen={true}
          homeTeam={homeTeam}
          awayTeam={awayTeam}
          result={kickoffResult}
          onContinue={proceedToGamePlay}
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
