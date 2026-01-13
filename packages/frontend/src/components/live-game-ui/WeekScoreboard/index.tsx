/**
 * Week Scoreboard Component
 *
 * Shows all games of the current week, highlighting the user's game
 */

import { Trophy, Clock } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/Card';
import type { WeekScoreboardProps, WeekGame } from './types';

function GameRow({ game }: { game: WeekGame }) {
  const isLive = game.status === 'in_progress';
  const isCompleted = game.status === 'completed';

  // Determine winner for completed games
  const homeWon = isCompleted && game.homeScore > game.awayScore;
  const awayWon = isCompleted && game.awayScore > game.homeScore;

  return (
    <div
      className={cn(
        'grid grid-cols-[1fr_auto_1fr] gap-2 p-3 rounded-lg transition-colors',
        game.isUserGame
          ? 'bg-primary/10 border-2 border-primary'
          : 'bg-muted/30 hover:bg-muted/50'
      )}
    >
      {/* Away Team */}
      <div className="flex items-center justify-end gap-2">
        <span
          className={cn(
            'text-sm font-medium truncate',
            awayWon && 'font-bold text-green-400'
          )}
        >
          {game.awayTeamAbbr}
        </span>
        {awayWon && <Trophy className="h-3 w-3 text-green-400" />}
      </div>

      {/* Score / Status */}
      <div className="flex items-center justify-center min-w-[80px]">
        {isLive ? (
          <div className="flex items-center gap-2">
            <div className="flex items-center gap-1 text-xs">
              <div className="w-2 h-2 rounded-full bg-red-500 animate-pulse" />
              <span className="text-red-500 font-medium">LIVE</span>
            </div>
            <div className="text-sm font-bold">
              {game.awayScore} - {game.homeScore}
            </div>
          </div>
        ) : isCompleted ? (
          <div className="text-sm font-bold">
            {game.awayScore} - {game.homeScore}
          </div>
        ) : (
          <div className="flex items-center gap-1 text-xs text-muted-foreground">
            <Clock className="h-3 w-3" />
            <span>Scheduled</span>
          </div>
        )}
      </div>

      {/* Home Team */}
      <div className="flex items-center gap-2">
        {homeWon && <Trophy className="h-3 w-3 text-green-400" />}
        <span
          className={cn(
            'text-sm font-medium truncate',
            homeWon && 'font-bold text-green-400'
          )}
        >
          {game.homeTeamAbbr}
        </span>
      </div>

      {/* Game Status Indicator */}
      {isLive && game.quarter && (
        <div className="col-span-3 text-center text-xs text-muted-foreground mt-1">
          Q{game.quarter} {game.timeRemaining !== undefined &&
            `- ${Math.floor(game.timeRemaining / 60)}:${String(game.timeRemaining % 60).padStart(2, '0')}`}
        </div>
      )}
    </div>
  );
}

export function WeekScoreboard({ games, currentWeek, className }: WeekScoreboardProps) {
  // Separate user's game from other games
  const userGame = games.find(g => g.isUserGame);
  const otherGames = games.filter(g => !g.isUserGame);

  // Calculate summary stats
  const liveGamesCount = games.filter(g => g.status === 'in_progress').length;
  const completedGamesCount = games.filter(g => g.status === 'completed').length;

  return (
    <Card className={cn('h-full', className)} data-testid="week-scoreboard">
      <CardHeader className="pb-3 border-b border-white/10">
        <div className="flex items-center justify-between">
          <CardTitle className="text-base sm:text-lg">
            Week {currentWeek} Games
          </CardTitle>
          {liveGamesCount > 0 && (
            <div className="flex items-center gap-1 text-xs text-red-500">
              <div className="w-2 h-2 rounded-full bg-red-500 animate-pulse" />
              <span className="font-medium">{liveGamesCount} LIVE</span>
            </div>
          )}
        </div>
        <div className="text-xs text-muted-foreground mt-1">
          {completedGamesCount} of {games.length} completed
        </div>
      </CardHeader>

      <CardContent className="p-3 space-y-2 max-h-[600px] overflow-y-auto">
        {/* User's Game - Highlighted at Top */}
        {userGame && (
          <div className="mb-3 pb-3 border-b border-primary/30">
            <div className="text-xs font-medium text-primary mb-2">YOUR GAME</div>
            <GameRow game={userGame} />
          </div>
        )}

        {/* Other Games */}
        {otherGames.length > 0 && (
          <>
            <div className="text-xs font-medium text-muted-foreground mb-2">
              OTHER GAMES
            </div>
            {otherGames.map((game) => (
              <GameRow key={game.id} game={game} />
            ))}
          </>
        )}

        {games.length === 0 && (
          <div className="text-center py-8 text-muted-foreground">
            <p className="text-sm">No games scheduled for this week</p>
          </div>
        )}
      </CardContent>
    </Card>
  );
}

export default WeekScoreboard;
