import { Calendar, Clock, Filter, ChevronLeft, ChevronRight, Trophy, Minus } from 'lucide-react';

import { Button } from '@game/components/ui/button/button';
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from '@game/components/ui/card/card';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@game/components/ui/select/select';
import { useTeamTextColor } from '@game/lib/teamColor/useTeamTextColor';

interface TeamInfo {
  id: string;
  name: string;
  city: string;
  abbreviation: string;
  primaryColor: string;
  secondaryColor: string;
  logoUrl: string | null;
}

interface Game {
  gameId: string;
  homeTeamId: string;
  awayTeamId: string;
  homeScore: number;
  awayScore: number;
  week: number;
  scheduledDate: string;
  status: 'scheduled' | 'in_progress' | 'completed' | 'postponed';
  quarter: number;
  timeRemaining: string | null;
  seasonId: string;
  homeTeam: TeamInfo | null;
  awayTeam: TeamInfo | null;
}

interface GameRecordsProps {
  games: Game[];
  isLoading?: boolean;
  pagination?: {
    limit: number;
    offset: number;
  };
  onPageChange?: (offset: number) => void;
  onStatusFilter?: (status: string) => void;
  onWeekFilter?: (week: number | null) => void;
  statusFilter?: string;
  weekFilter?: number | null;
  onGameClick?: (gameId: string) => void;
}

export function GameRecords({
  games,
  isLoading = false,
  pagination,
  onPageChange,
  onStatusFilter,
  onWeekFilter,
  statusFilter = 'all',
  weekFilter,
  onGameClick,
}: GameRecordsProps) {
  const teamText = useTeamTextColor();
  const getStatusBadge = (status: Game['status']) => {
    switch (status) {
      case 'completed':
        return (
          <span className="px-2 py-0.5 text-xs rounded-full bg-green-500/20 text-green-500">
            Final
          </span>
        );
      case 'in_progress':
        return (
          <span className="px-2 py-0.5 text-xs rounded-full bg-yellow-500/20 text-yellow-500 animate-pulse">
            Live
          </span>
        );
      case 'scheduled':
        return (
          <span className="px-2 py-0.5 text-xs rounded-full bg-blue-500/20 text-blue-500">
            Scheduled
          </span>
        );
      case 'postponed':
        return (
          <span className="px-2 py-0.5 text-xs rounded-full bg-red-500/20 text-red-500">
            Postponed
          </span>
        );
    }
  };

  const formatDate = (dateStr: string) => {
    const date = new Date(dateStr);
    return date.toLocaleDateString('en-US', {
      weekday: 'short',
      month: 'short',
      day: 'numeric',
    });
  };

  const getWinner = (game: Game): 'home' | 'away' | 'tie' | null => {
    if (game.status !== 'completed') return null;
    if (game.homeScore > game.awayScore) return 'home';
    if (game.awayScore > game.homeScore) return 'away';
    return 'tie';
  };

  const weeks = Array.from({ length: 18 }, (_, i) => i + 1);

  if (isLoading) {
    return (
      <Card data-testid="game-records">
        <CardHeader className="pb-2">
          <CardTitle className="flex items-center gap-2 text-base">
            <Calendar className="h-4 w-4" />
            Game Records
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex justify-center py-8">
            <div className="animate-spin h-8 w-8 border-2 border-primary border-t-transparent rounded-full" />
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card data-testid="game-records">
      <CardHeader className="pb-2">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
          <div>
            <CardTitle className="flex items-center gap-2 text-base">
              <Calendar className="h-4 w-4" />
              Game Records
            </CardTitle>
            <CardDescription>{games.length} games</CardDescription>
          </div>
          <div className="flex gap-2">
            {onStatusFilter && (
              <Select value={statusFilter} onValueChange={onStatusFilter}>
                <SelectTrigger className="w-28 h-8 text-xs">
                  <Filter className="h-3 w-3 mr-1" />
                  <SelectValue placeholder="Status" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Games</SelectItem>
                  <SelectItem value="completed">Completed</SelectItem>
                  <SelectItem value="scheduled">Scheduled</SelectItem>
                  <SelectItem value="in_progress">Live</SelectItem>
                  <SelectItem value="postponed">Postponed</SelectItem>
                </SelectContent>
              </Select>
            )}
            {onWeekFilter && (
              <Select
                value={weekFilter?.toString() ?? 'all'}
                onValueChange={(v) => onWeekFilter(v === 'all' ? null : parseInt(v, 10))}
              >
                <SelectTrigger className="w-24 h-8 text-xs">
                  <Clock className="h-3 w-3 mr-1" />
                  <SelectValue placeholder="Week" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Weeks</SelectItem>
                  {weeks.map((week) => (
                    <SelectItem key={week} value={week.toString()}>
                      Week {week}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}
          </div>
        </div>
      </CardHeader>
      <CardContent>
        {games.length === 0 ? (
          <p className="text-sm text-muted-foreground text-center py-4">
            No games found matching the criteria
          </p>
        ) : (
          <div className="space-y-3">
            {games.map((game) => {
              const winner = getWinner(game);
              return (
                <div
                  key={game.gameId}
                  className={`rounded-lg border p-3 transition-colors ${
                    onGameClick ? 'hover:bg-muted/50 cursor-pointer' : ''
                  }`}
                  onClick={() => onGameClick?.(game.gameId)}
                >
                  {/* Header Row */}
                  <div className="flex items-center justify-between mb-2">
                    <div className="flex items-center gap-2 text-xs text-muted-foreground">
                      <span>Week {game.week}</span>
                      <span>•</span>
                      <span>{formatDate(game.scheduledDate)}</span>
                    </div>
                    {getStatusBadge(game.status)}
                  </div>

                  {/* Game Content */}
                  <div className="flex items-center gap-4">
                    {/* Away Team */}
                    <div
                      className={`flex-1 flex items-center gap-2 ${
                        winner === 'away' ? 'opacity-100' : winner ? 'opacity-60' : ''
                      }`}
                    >
                      {game.awayTeam && (
                        <>
                          <div
                            className="flex h-10 w-10 items-center justify-center rounded text-xs font-bold shrink-0"
                            style={{
                              backgroundColor: game.awayTeam.primaryColor,
                              color: teamText(
                                game.awayTeam.secondaryColor,
                                game.awayTeam.primaryColor
                              ),
                            }}
                          >
                            {game.awayTeam.abbreviation}
                          </div>
                          <div className="min-w-0">
                            <p className="font-medium truncate">{game.awayTeam.city}</p>
                            <p className="text-xs text-muted-foreground truncate">
                              {game.awayTeam.name}
                            </p>
                          </div>
                        </>
                      )}
                    </div>

                    {/* Score */}
                    <div className="flex items-center gap-3 shrink-0">
                      <div
                        className={`text-2xl font-bold ${
                          winner === 'away' ? 'text-foreground' : 'text-muted-foreground'
                        }`}
                      >
                        {game.awayScore}
                      </div>
                      <div className="flex flex-col items-center">
                        {winner === 'tie' ? (
                          <Minus className="h-4 w-4 text-muted-foreground" />
                        ) : winner ? (
                          <Trophy className="h-4 w-4 text-yellow-500" />
                        ) : (
                          <span className="text-xs text-muted-foreground">@</span>
                        )}
                        {game.status === 'in_progress' && (
                          <span className="text-xs text-yellow-500 mt-1">
                            Q{game.quarter} {game.timeRemaining}
                          </span>
                        )}
                      </div>
                      <div
                        className={`text-2xl font-bold ${
                          winner === 'home' ? 'text-foreground' : 'text-muted-foreground'
                        }`}
                      >
                        {game.homeScore}
                      </div>
                    </div>

                    {/* Home Team */}
                    <div
                      className={`flex-1 flex items-center gap-2 justify-end ${
                        winner === 'home' ? 'opacity-100' : winner ? 'opacity-60' : ''
                      }`}
                    >
                      {game.homeTeam && (
                        <>
                          <div className="min-w-0 text-right">
                            <p className="font-medium truncate">{game.homeTeam.city}</p>
                            <p className="text-xs text-muted-foreground truncate">
                              {game.homeTeam.name}
                            </p>
                          </div>
                          <div
                            className="flex h-10 w-10 items-center justify-center rounded text-xs font-bold shrink-0"
                            style={{
                              backgroundColor: game.homeTeam.primaryColor,
                              color: teamText(
                                game.homeTeam.secondaryColor,
                                game.homeTeam.primaryColor
                              ),
                            }}
                          >
                            {game.homeTeam.abbreviation}
                          </div>
                        </>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}

            {/* Pagination */}
            {pagination && onPageChange && (
              <div className="flex items-center justify-between pt-4 border-t">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => onPageChange(Math.max(0, pagination.offset - pagination.limit))}
                  disabled={pagination.offset === 0}
                >
                  <ChevronLeft className="h-4 w-4 mr-1" />
                  Previous
                </Button>
                <span className="text-xs text-muted-foreground">
                  Showing {pagination.offset + 1} - {pagination.offset + games.length}
                </span>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => onPageChange(pagination.offset + pagination.limit)}
                  disabled={games.length < pagination.limit}
                >
                  Next
                  <ChevronRight className="h-4 w-4 ml-1" />
                </Button>
              </div>
            )}
          </div>
        )}
      </CardContent>
    </Card>
  );
}

export default GameRecords;
