/**
 * Week Scoreboard Component
 *
 * Shows all games of the current week, highlighting the user's game, in the broadcast's colors
 */

import { Clock } from 'lucide-react';
import { useEffect, useState } from 'react';

import { GameHighlight } from './components/gameHighlight/gameHighlight';
import type { WeekScoreboardProps, WeekGame } from './types';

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

  if (game.homeScore !== prevScore.home || game.awayScore !== prevScore.away) {
    setScoreAnimating((prev) => ({
      home: prev.home || game.homeScore !== prevScore.home,
      away: prev.away || game.awayScore !== prevScore.away,
    }));
    setPrevScore({ home: game.homeScore, away: game.awayScore });
  }

  useEffect(() => {
    if (!scoreAnimating.home && !scoreAnimating.away) return;
    const timer = setTimeout(() => setScoreAnimating({ home: false, away: false }), 1000);
    return () => clearTimeout(timer);
  }, [scoreAnimating]);

  // Calculate game progress (0-100%)
  const calculateProgress = (): number => {
    if (!isLive || game.quarter === undefined || game.quarter === 0) return 0;
    const quarterProgress = (game.quarter - 1) * 25;
    const timeInQuarter =
      game.timeRemaining !== undefined && game.timeRemaining > 0
        ? ((900 - game.timeRemaining) / 900) * 25
        : 0;
    return Math.min(100, quarterProgress + timeInQuarter);
  };

  // Determine winner for completed games
  const homeWon = isCompleted && game.homeScore > game.awayScore;
  const awayWon = isCompleted && game.awayScore > game.homeScore;

  const progress = calculateProgress();

  return (
    <div className="space-y-0.5" data-testid="week-game">
      <div
        className={cn(
          'grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-stretch overflow-hidden rounded-md border border-broadcast-line bg-broadcast-surface text-broadcast-ink',
          game.isUserGame && 'ring-2 ring-broadcast-live'
        )}
      >
        <div className="flex items-center justify-between gap-2 px-3 py-1.5">
          <div className="flex min-w-0 items-center gap-1">
            <span
              className={cn(
                'truncate font-display text-sm tracking-wide',
                awayWon && 'font-semibold'
              )}
            >
              {game.awayTeamAbbr}
            </span>
            {isLive && game.lastScoringTeam === 'away' && (
              <FootballIcon className="h-3 w-3 animate-pulse text-broadcast-amber" />
            )}
          </div>
          {!isScheduled && (
            <span
              className={cn(
                'font-display text-lg tabular-nums transition-all duration-300',
                awayWon && 'font-semibold text-broadcast-amber',
                scoreAnimating.away && 'scale-125 text-broadcast-amber'
              )}
            >
              {game.awayScore}
            </span>
          )}
        </div>

        <div className="flex min-w-14 items-center justify-center bg-broadcast-raised px-2 font-display text-[11px] tracking-[0.08em]">
          {isLive ? (
            <div className="flex flex-col items-center">
              <div className="flex items-center gap-1 text-broadcast-live">
                <div className="h-1.5 w-1.5 animate-pulse rounded-full bg-broadcast-live" />
                <span>LIVE</span>
              </div>
              {(game.quarter ?? 0) > 0 && (
                <span className="text-broadcast-muted">Q{game.quarter}</span>
              )}
            </div>
          ) : isCompleted ? (
            <span className="text-broadcast-amber">FINAL</span>
          ) : (
            <Clock className="h-3 w-3 text-broadcast-muted" />
          )}
        </div>

        <div className="flex items-center justify-between gap-2 px-3 py-1.5">
          {!isScheduled && (
            <span
              className={cn(
                'font-display text-lg tabular-nums transition-all duration-300',
                homeWon && 'font-semibold text-broadcast-amber',
                scoreAnimating.home && 'scale-125 text-broadcast-amber'
              )}
            >
              {game.homeScore}
            </span>
          )}
          <div className="flex min-w-0 items-center gap-1">
            {isLive && game.lastScoringTeam === 'home' && (
              <FootballIcon className="h-3 w-3 animate-pulse text-broadcast-amber" />
            )}
            <span
              className={cn(
                'truncate font-display text-sm tracking-wide',
                homeWon && 'font-semibold'
              )}
            >
              {game.homeTeamAbbr}
            </span>
          </div>
        </div>
      </div>

      {isLive && (
        <div
          data-testid="week-game-progress"
          className="h-[2px] w-full overflow-hidden rounded-sm bg-broadcast-line"
        >
          <div
            className="h-full bg-broadcast-amber transition-all duration-500 ease-out"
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
    <section
      aria-label="This week's other games"
      className={cn(
        'overflow-hidden rounded-lg border border-broadcast-line bg-broadcast-raised',
        className
      )}
      data-testid="week-scoreboard"
    >
      <div className="flex items-center justify-between border-b border-broadcast-line px-4 py-3">
        <h3 className="m-0 font-display text-sm font-medium tracking-[0.1em] text-broadcast-ink">
          NFL · WEEK {currentWeek}
        </h3>
        {liveGamesCount > 0 && (
          <div className="flex items-center gap-1 font-display text-xs tracking-[0.08em] text-broadcast-live">
            <div className="h-2 w-2 animate-pulse rounded-full bg-broadcast-live" />
            <span>{liveGamesCount} LIVE</span>
          </div>
        )}
      </div>

      <div className="max-h-[500px] overflow-y-auto p-2">
        {games.length > 0 ? (
          <>
            <div className="grid gap-1.5 sm:grid-cols-2">
              {games.map((game) => (
                <GameRow key={game.id} game={game} />
              ))}
            </div>
            {games.every((g) => g.status === 'scheduled') && (
              <p className="px-2 py-2 text-center text-[10px] text-broadcast-muted">
                Games will update as they progress
              </p>
            )}
          </>
        ) : (
          <p className="py-8 text-center text-sm text-broadcast-muted">No other games this week</p>
        )}
      </div>
    </section>
  );
}

export default WeekScoreboard;
