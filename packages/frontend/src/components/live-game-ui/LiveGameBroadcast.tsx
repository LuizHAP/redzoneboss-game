/**
 * Live Game Broadcast Component
 *
 * Main container component that orchestrates all live game UI elements
 * into a broadcast-style interface.
 */

import * as React from 'react';
import { ArrowLeft, Tv, Volume2, VolumeX, Maximize2, BarChart3, AlertCircle } from 'lucide-react';
import { Link, useNavigate } from '@tanstack/react-router';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { useGamePlay, GamePlayProvider, type TeamInfo } from '@/lib/gamePlay';
import { FieldVisualization } from './FieldVisualization';
import { ScoreDisplay } from './ScoreDisplay';
import { PlayByPlayCommentary } from './PlayByPlayCommentary';
import { PlayerStatsPanel } from './PlayerStatsPanel';
import { TacticalPrompts, GameControls } from './TacticalPrompts';

interface LiveGameBroadcastProps {
  /** Game ID */
  gameId: string;
  /** Home team info */
  homeTeam: TeamInfo;
  /** Away team info */
  awayTeam: TeamInfo;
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
  backUrl = '/schedule',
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
    initializeGame,
    startGame,
    pauseGame,
    resumeGame,
    playNextPlay,
    setSimulationSpeed,
    submitDecision,
    simulateInstantly,
  } = useGamePlay();

  const [isMuted, setIsMuted] = React.useState(false);
  const [_isFullscreen, setIsFullscreen] = React.useState(false);
  const [showGameStatus, setShowGameStatus] = React.useState(false);
  const [hasViewedStatus, setHasViewedStatus] = React.useState(false);

  // Initialize game on mount
  React.useEffect(() => {
    initializeGame(gameId, homeTeam, awayTeam);
  }, [gameId, homeTeam, awayTeam, initializeGame]);

  // Detect when game is over and show status modal
  React.useEffect(() => {
    if (gameState?.phase === 'game_over' && !showGameStatus && !hasViewedStatus) {
      setShowGameStatus(true);
    }
  }, [gameState?.phase, showGameStatus, hasViewedStatus]);

  // Auto-advance to next week after viewing status
  const handleViewStatusComplete = React.useCallback(async () => {
    setShowGameStatus(false);
    setHasViewedStatus(true);

    try {
      // Advance to next week
      const response = await fetch(`${import.meta.env.VITE_API_URL || 'http://localhost:3001/api'}/schedule/advance-week`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
      });

      if (response.ok) {
        console.log('[LiveGame] Advanced to next week');
        // Navigate back to dashboard
        navigate({ to: '/dashboard' });
      } else {
        console.error('[LiveGame] Failed to advance week');
        // Still navigate back even if advance fails
        navigate({ to: '/dashboard' });
      }
    } catch (error) {
      console.error('[LiveGame] Error advancing week:', error);
      navigate({ to: '/dashboard' });
    }
  }, [navigate]);

  // Handle fullscreen
  const toggleFullscreen = React.useCallback(() => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen();
      setIsFullscreen(true);
    } else {
      document.exitFullscreen();
      setIsFullscreen(false);
    }
  }, []);

  // Keyboard shortcuts
  React.useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Quick select for tactical prompts
      if (isAwaitingDecision && tacticalPrompt) {
        const num = Number.parseInt(e.key);
        if (num >= 1 && num <= tacticalPrompt.options.length) {
          submitDecision(tacticalPrompt.options[num - 1].id);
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
    startGame,
    pauseGame,
    resumeGame,
    playNextPlay,
    submitDecision,
    toggleFullscreen,
  ]);

  if (error) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="error max-w-md">
          <h2 className="text-lg font-bold mb-2">Error Loading Game</h2>
          <p>{error}</p>
          <Link to={backUrl}>
            <Button variant="outline" className="mt-4">
              <ArrowLeft className="h-4 w-4 mr-2" />
              Go Back
            </Button>
          </Link>
        </div>
      </div>
    );
  }

  const isHomePossession = gameState?.possession?.isHome ?? true;
  const currentTeam = isHomePossession ? homeTeam : awayTeam;

  return (
    <div
      className={cn(
        'min-h-screen bg-gradient-to-b from-black via-zinc-900 to-black',
        className
      )}
      data-testid="live-game-broadcast"
    >
      {/* Broadcast Header */}
      <header className="sticky top-0 z-50 bg-black/80 backdrop-blur-sm border-b border-white/10">
        <div className="container mx-auto px-4 py-3 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <Link to={backUrl}>
              <Button variant="ghost" size="sm">
                <ArrowLeft className="h-4 w-4 mr-2" />
                Back
              </Button>
            </Link>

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
              onClick={() => setIsMuted(!isMuted)}
              className="hidden sm:flex"
            >
              {isMuted ? (
                <VolumeX className="h-4 w-4" />
              ) : (
                <Volume2 className="h-4 w-4" />
              )}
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

        {/* Field Visualization */}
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

        {/* Game Controls */}
        <GameControls
          isPlaying={isPlaying}
          isPaused={isPaused}
          isLoading={isLoading}
          speed={speed}
          phase={gameState?.phase ?? 'pre_game'}
          onStart={startGame}
          onPause={pauseGame}
          onResume={resumeGame}
          onNextPlay={playNextPlay}
          onSpeedChange={setSimulationSpeed}
          onSimulateInstantly={simulateInstantly}
        />

        {/* Main Content Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 sm:gap-6">
          {/* Play-by-Play (Left/Main) */}
          <div className="lg:col-span-2 order-2 lg:order-1">
            <PlayByPlayCommentary plays={plays} className="h-[400px] lg:h-[500px]" />
          </div>

          {/* Right Sidebar */}
          <div className="space-y-4 sm:space-y-6 order-1 lg:order-2">
            {/* Tactical Prompts - Hidden during decisions */}
            {!isAwaitingDecision && (
              <TacticalPrompts
                prompt={null}
                isAwaitingDecision={false}
                onDecision={submitDecision}
                currentTeam={currentTeam}
              />
            )}

            {/* Player Stats */}
            <PlayerStatsPanel
              homeTeam={homeTeam}
              awayTeam={awayTeam}
              homeTeamStats={homeTeamStats}
              awayTeamStats={awayTeamStats}
              playerStats={playerStats}
              className={isAwaitingDecision ? 'hidden lg:block' : ''}
            />
          </div>
        </div>

        {/* Keyboard Shortcuts Help */}
        <div className="text-center text-xs text-muted-foreground space-x-4 py-4 hidden sm:block">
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

      {/* Tactical Decision Modal */}
      {isAwaitingDecision && tacticalPrompt && (
        <div className="fixed inset-0 bg-black/70 flex items-center justify-center z-50 p-4">
          <div className="bg-background rounded-lg shadow-xl max-w-lg w-full max-h-[90vh] overflow-y-auto border border-primary/20">
            <div className="p-6">
              <div className="flex items-center gap-3 mb-4">
                <div className="p-2 rounded-full bg-primary/20">
                  <AlertCircle className="h-6 w-6 text-primary" />
                </div>
                <div>
                  <h3 className="text-lg font-semibold">Tactical Decision</h3>
                  <p className="text-sm text-muted-foreground">
                    {currentTeam ? `${currentTeam.city} ${currentTeam.name}` : 'Your team'}
                  </p>
                </div>
              </div>

              {/* Game Situation Context */}
              <div className="mb-4 p-3 rounded-lg bg-muted/50 border">
                <h5 className="text-sm font-medium mb-2 text-muted-foreground">GAME SITUATION</h5>
                <div className="grid grid-cols-2 gap-3 text-sm">
                  <div>
                    <span className="text-muted-foreground">Down & Distance:</span>
                    <div className="font-medium">
                      {gameState?.downAndDistance?.down} & {gameState?.downAndDistance?.distance}
                    </div>
                  </div>
                  <div>
                    <span className="text-muted-foreground">Field Position:</span>
                    <div className="font-medium">
                      {gameState?.downAndDistance?.lineOfScrimmage} yard line
                    </div>
                  </div>
                  <div>
                    <span className="text-muted-foreground">Score:</span>
                    <div className="font-medium">
                      {gameState?.score.away} - {gameState?.score.home}
                    </div>
                  </div>
                  <div>
                    <span className="text-muted-foreground">Time:</span>
                    <div className="font-medium">
                      Q{gameState?.clock.quarter} - {Math.floor((gameState?.clock.timeRemaining || 0) / 60)}:{String((gameState?.clock.timeRemaining || 0) % 60).padStart(2, '0')}
                    </div>
                  </div>
                </div>
                {gameState?.downAndDistance && (
                  <div className="mt-3 pt-2 border-t border-border/50">
                    {/* Simple field visualization */}
                    <div className="mb-2">
                      <div className="text-xs text-muted-foreground mb-1">Field Position:</div>
                      <div className="relative h-6 bg-green-900 rounded border">
                        {/* Yard markers */}
                        <div className="absolute left-0 top-0 bottom-0 w-px bg-white/30" style={{ left: '10%' }} />
                        <div className="absolute left-0 top-0 bottom-0 w-px bg-white/30" style={{ left: '20%' }} />
                        <div className="absolute left-0 top-0 bottom-0 w-px bg-white/30" style={{ left: '30%' }} />
                        <div className="absolute left-0 top-0 bottom-0 w-px bg-white/30" style={{ left: '40%' }} />
                        <div className="absolute left-0 top-0 bottom-0 w-px bg-white/30" style={{ left: '50%' }} />
                        <div className="absolute left-0 top-0 bottom-0 w-px bg-white/30" style={{ left: '60%' }} />
                        <div className="absolute left-0 top-0 bottom-0 w-px bg-white/30" style={{ left: '70%' }} />
                        <div className="absolute left-0 top-0 bottom-0 w-px bg-white/30" style={{ left: '80%' }} />
                        <div className="absolute left-0 top-0 bottom-0 w-px bg-white/30" style={{ left: '90%' }} />

                        {/* Ball position */}
                        <div
                          className="absolute top-0 bottom-0 w-1 bg-yellow-400 rounded-full shadow-sm"
                          style={{
                            left: `${Math.max(2, Math.min(98, gameState.downAndDistance.lineOfScrimmage))}%`
                          }}
                        />

                        {/* First down marker */}
                        <div
                          className="absolute top-0 bottom-0 w-0.5 bg-blue-400 opacity-70"
                          style={{
                            left: `${Math.max(2, Math.min(98, gameState.downAndDistance.firstDownMarker))}%`
                          }}
                        />
                      </div>
                      <div className="flex justify-between text-[10px] text-muted-foreground mt-1">
                        <span>0</span>
                        <span>50</span>
                        <span>100</span>
                      </div>
                    </div>
                    <div className="flex justify-between text-xs">
                      <span className="text-muted-foreground">
                        Ball at {gameState.downAndDistance.lineOfScrimmage} • {gameState.downAndDistance.distance} to go
                      </span>
                      <span className="text-blue-400">
                        1st down at {gameState.downAndDistance.firstDownMarker}
                      </span>
                    </div>
                  </div>
                )}
              </div>

              <div className="mb-6">
                <h4 className="font-medium mb-3">{tacticalPrompt.message}</h4>
                <div className="space-y-2">
                  {tacticalPrompt.options.map((option) => {
                    let enhancedDescription = option.description || '';
                    let optionClassName = '';

                    // Add field goal distance and success rate
                    if (option.id === 'field_goal' && gameState?.downAndDistance) {
                      const yardLine = gameState.downAndDistance.lineOfScrimmage;
                      const distance = 100 - yardLine + 17; // Distance from goal posts
                      const successRate = Math.max(0.1, Math.min(0.95, 1 - (distance - 20) * 0.05));
                      const successPercent = Math.round(successRate * 100);
                      enhancedDescription = `${distance} yards • ~${successPercent}% success rate`;
                      optionClassName = 'ring-1 ring-orange-500/30';
                    }

                    return (
                      <Button
                        key={option.id}
                        onClick={() => submitDecision(option.id)}
                        variant="outline"
                        className={`w-full justify-start h-auto p-3 ${optionClassName}`}
                        style={{
                          borderColor: option.id === 'field_goal' ? '#f97316' : `${currentTeam?.primaryColor}40`,
                        }}
                      >
                        <div className="text-left">
                          <div className="font-medium">{option.label}</div>
                          <div className="text-sm text-muted-foreground mt-1">
                            {enhancedDescription}
                          </div>
                        </div>
                      </Button>
                    );
                  })}
                </div>
              </div>
            </div>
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
                    <div className="text-sm font-medium text-muted-foreground mb-1">{homeTeam.abbreviation}</div>
                    <div className="text-lg font-bold" style={{ color: homeTeam.primaryColor }}>
                      {homeTeamStats?.totalYards || 0} YDS
                    </div>
                    <div className="text-xs text-muted-foreground">
                      {homeTeamStats?.passingYards || 0} PASS / {homeTeamStats?.rushingYards || 0} RUSH
                    </div>
                  </div>

                  {/* Away Team Stats */}
                  <div className="text-center p-3 rounded-lg bg-background/50">
                    <div className="text-sm font-medium text-muted-foreground mb-1">{awayTeam.abbreviation}</div>
                    <div className="text-lg font-bold" style={{ color: awayTeam.primaryColor }}>
                      {awayTeamStats?.totalYards || 0} YDS
                    </div>
                    <div className="text-xs text-muted-foreground">
                      {awayTeamStats?.passingYards || 0} PASS / {awayTeamStats?.rushingYards || 0} RUSH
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
              </div>

              {/* Continue Button */}
              <Button
                onClick={handleViewStatusComplete}
                className="w-full"
                size="lg"
              >
                Continue to Next Week
              </Button>
            </div>
          </div>
        </div>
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
