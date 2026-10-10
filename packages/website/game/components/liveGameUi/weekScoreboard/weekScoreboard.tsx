/**
 * Week Scoreboard Component
 *
 * Shows all games of the current week, highlighting the user's game
 */

import { Clock } from 'lucide-react';
import { useEffect, useState } from 'react';

import { GameHighlight } from './components/gameHighlight/gameHighlight';
import type { WeekScoreboardProps, WeekGame } from './types';

import { Card, CardHeader, CardTitle, CardContent } from '@game/components/ui/card/card';
import { cn } from '@game/lib/utils';

// Football Icon Component
function FootballIcon({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="currentColor"
      className={className}
      xmlns="http://www.w3.org/2000/svg"
    >
      <path d="M20.49 3.51a12.05 12.05 0 0 0-17 0 12.05 12.05 0 0 0 0 17 12.05 12.05 0 0 0 17 0 12.05 12.05 0 0 0 0-17zM11 7h2v2h-2V7zm0 4h2v2h-2v-2zm0 4h2v2h-2v-2z" />
      <path d="M8 10h8M8 12h8M8 14h8" stroke="currentColor" strokeWidth="0.5" fill="none" />
    </svg>
  );
}

function GameRow({ game }: { game: WeekGame }) {
  const isLive = game.status === 'in_progress';
  const isCompleted = game.status === 'completed';
  const isScheduled = game.status === 'scheduled';

  // Track previous scores for animation
  const [prevScore, setPrevScore] = useState({ home: game.homeScore, away: game.awayScore });
  const [scoreAnimating, setScoreAnimating] = useState({ home: false, away: false });

  // Detect score changes and trigger animation
  useEffect(() => {
    if (game.homeScore !== prevScore.home) {
      setScoreAnimating((prev) => ({ ...prev, home: true }));
      setTimeout(() => setScoreAnimating((prev) => ({ ...prev, home: false })), 1000);
      setPrevScore((prev) => ({ ...prev, home: game.homeScore }));
    }
    if (game.awayScore !== prevScore.away) {
      setScoreAnimating((prev) => ({ ...prev, away: true }));
      setTimeout(() => setScoreAnimating((prev) => ({ ...prev, away: false })), 1000);
      setPrevScore((prev) => ({ ...prev, away: game.awayScore }));
    }
  }, [game.homeScore, game.awayScore, prevScore]);

  // Calculate game progress (0-100%)
  const calculateProgress = (): number => {
    if (!isLive || !game.quarter) return 0;
    const quarterProgress = (game.quarter - 1) * 25;
    const timeInQuarter = game.timeRemaining ? ((900 - game.timeRemaining) / 900) * 25 : 0;
    return Math.min(100, quarterProgress + timeInQuarter);
  };

  // Determine winner for completed games
  const homeWon = isCompleted && game.homeScore > game.awayScore;
  const awayWon = isCompleted && game.awayScore > game.homeScore;

  const progress = calculateProgress();

  return (
    <div className="space-y-0.5">
      <div
        className={cn(
          'flex items-stretch gap-0 rounded-lg overflow-hidden transition-all',
          game.isUserGame ? 'ring-2 ring-primary shadow-lg' : 'hover:ring-1 hover:ring-white/20'
        )}
      >
        {/* Away Team Section */}
        <div
          className={cn(
            'flex items-center justify-between px-3 py-2 flex-1',
            'bg-gradient-to-r from-slate-700 to-slate-600',
            awayWon && 'from-green-700 to-green-600',
            game.isUserGame && 'from-primary/30 to-primary/20'
          )}
        >
          <div className="flex items-center gap-1">
            <span className={cn('text-sm font-medium truncate', awayWon && 'font-bold')}>
              {game.awayTeamAbbr}
            </span>
            {isLive && game.lastScoringTeam === 'away' && (
              <FootballIcon className="h-3 w-3 text-orange-400 animate-pulse" />
            )}
          </div>
          {!isScheduled && (
            <span
              className={cn(
                'text-lg font-bold ml-2 transition-all duration-300',
                awayWon && 'text-green-200',
                scoreAnimating.away && 'text-yellow-400 scale-125'
              )}
            >
              {game.awayScore}
            </span>
          )}
        </div>

        {/* Score/Status Center */}
        <div className="flex items-center justify-center bg-black/40 px-3 min-w-[60px]">
          {isLive ? (
            <div className="flex flex-col items-center">
              <div className="flex items-center gap-1">
                <div className="w-1.5 h-1.5 rounded-full bg-red-500 animate-pulse" />
                <span className="text-[10px] text-red-500 font-bold">LIVE</span>
              </div>
              {game.quarter && (
                <span className="text-[10px] text-muted-foreground mt-0.5">Q{game.quarter}</span>
              )}
            </div>
          ) : isCompleted ? (
            <span className="text-[10px] text-green-500 font-medium">FINAL</span>
          ) : (
            <div className="flex items-center gap-1">
              <Clock className="h-3 w-3 text-muted-foreground" />
            </div>
          )}
        </div>

        {/* Home Team Section */}
        <div
          className={cn(
            'flex items-center justify-between px-3 py-2 flex-1',
            'bg-gradient-to-l from-slate-700 to-slate-600',
            homeWon && 'from-green-700 to-green-600',
            game.isUserGame && 'from-primary/30 to-primary/20'
          )}
        >
          {!isScheduled && (
            <span
              className={cn(
                'text-lg font-bold mr-2 transition-all duration-300',
                homeWon && 'text-green-200',
                scoreAnimating.home && 'text-yellow-400 scale-125'
              )}
            >
              {game.homeScore}
            </span>
          )}
          <div className="flex items-center gap-1">
            {isLive && game.lastScoringTeam === 'home' && (
              <FootballIcon className="h-3 w-3 text-orange-400 animate-pulse" />
            )}
            <span className={cn('text-sm font-medium truncate', homeWon && 'font-bold')}>
              {game.homeTeamAbbr}
            </span>
          </div>
        </div>
      </div>

      {/* Game Progress Bar (only for live games) */}
      {isLive && (
        <div className="w-full h-1 bg-slate-700/50 rounded-full overflow-hidden">
          <div
            className="h-full bg-gradient-to-r from-primary to-accent transition-all duration-500 ease-out"
            style={{ width: `${progress}%` }}
          />
        </div>
      )}
      <GameHighlight game={game} />
    </div>
  );
}

export function WeekScoreboard({ games, currentWeek, className }: WeekScoreboardProps) {
  // Calculate summary stats
  const liveGamesCount = games.filter((g) => g.status === 'in_progress').length;

  return (
    <Card className={cn('h-full', className)} data-testid="week-scoreboard">
      <CardHeader className="pb-2 border-b border-white/10">
        <div className="flex items-center justify-between">
          <CardTitle className="text-sm font-bold uppercase tracking-wider">
            NFL - Week {currentWeek}
          </CardTitle>
          {liveGamesCount > 0 && (
            <div className="flex items-center gap-1 text-xs text-red-500">
              <div className="w-2 h-2 rounded-full bg-red-500 animate-pulse" />
              <span className="font-medium">{liveGamesCount} LIVE</span>
            </div>
          )}
        </div>
      </CardHeader>

      <CardContent className="p-2 space-y-1.5 max-h-[500px] overflow-y-auto">
        {games.length > 0 ? (
          <>
            {games.map((game) => (
              <GameRow key={game.id} game={game} />
            ))}
            {games.every((g) => g.status === 'scheduled') && (
              <div className="text-center py-2 px-2">
                <p className="text-[10px] text-muted-foreground/60">
                  Games will update as they progress
                </p>
              </div>
            )}
          </>
        ) : (
          <div className="text-center py-8 text-muted-foreground">
            <p className="text-sm">No other games this week</p>
          </div>
        )}
      </CardContent>
    </Card>
  );
}

export default WeekScoreboard;
