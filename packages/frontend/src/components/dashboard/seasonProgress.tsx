import { Calendar, Trophy, Target, Clock, ChevronRight } from 'lucide-react';

import { Button } from '@/components/ui/button/button';
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from '@/components/ui/card/card';

interface TeamStats {
  wins: number;
  losses: number;
  ties: number;
  pointsFor: number;
  pointsAgainst: number;
  divisionRank?: number;
  conferenceRank?: number;
}

interface Season {
  id: string;
  year: number;
  name: string;
  status: 'upcoming' | 'preseason' | 'regular' | 'playoffs' | 'completed';
  currentWeek: number;
  totalWeeks: number;
}

interface SeasonProgressProps {
  season: Season | null;
  teamStats: TeamStats | null;
  teamPrimaryColor: string;
  teamSecondaryColor: string;
  onStartSeason?: () => void;
}

// Get status label and color
function getStatusDisplay(status: Season['status']): { label: string; color: string } {
  switch (status) {
    case 'upcoming':
      return { label: 'Upcoming', color: '#6c757d' };
    case 'preseason':
      return { label: 'Preseason', color: '#17a2b8' };
    case 'regular':
      return { label: 'Regular Season', color: '#28a745' };
    case 'playoffs':
      return { label: 'Playoffs', color: '#ffc107' };
    case 'completed':
      return { label: 'Completed', color: '#6c757d' };
    default:
      return { label: status, color: '#6c757d' };
  }
}

// Calculate win percentage
function calculateWinPercentage(wins: number, losses: number, ties: number): string {
  const totalGames = wins + losses + ties;
  if (totalGames === 0) return '.000';
  const percentage = (wins + ties * 0.5) / totalGames;
  return percentage.toFixed(3).slice(1); // Remove leading 0
}

export function SeasonProgress({
  season,
  teamStats,
  teamPrimaryColor,
  teamSecondaryColor: _teamSecondaryColor,
  onStartSeason,
}: SeasonProgressProps) {
  // Prevent unused variable warning (reserved for future use)
  void _teamSecondaryColor;
  // No active season
  if (!season) {
    return (
      <Card data-testid="season-progress">
        <CardHeader className="pb-2">
          <CardTitle className="flex items-center gap-2 text-base">
            <Calendar className="h-4 w-4" />
            Current Season
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="text-center py-6">
            <div
              className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full"
              style={{ backgroundColor: `${teamPrimaryColor}15` }}
            >
              <Calendar className="h-8 w-8" style={{ color: teamPrimaryColor }} />
            </div>
            <p className="text-lg font-semibold text-muted-foreground">No Active Season</p>
            <p className="text-sm text-muted-foreground mt-1 mb-4">
              Start a new season to begin playing games
            </p>
            <Button variant="gradient" onClick={onStartSeason} disabled={!onStartSeason}>
              Start New Season
              <ChevronRight className="h-4 w-4 ml-1" />
            </Button>
          </div>
        </CardContent>
      </Card>
    );
  }

  const statusDisplay = getStatusDisplay(season.status);
  const progressPercentage = Math.round((season.currentWeek / season.totalWeeks) * 100);

  return (
    <Card data-testid="season-progress">
      <CardHeader className="pb-2">
        <CardTitle className="flex items-center gap-2 text-base">
          <Calendar className="h-4 w-4" />
          {season.name}
        </CardTitle>
        <CardDescription className="flex items-center justify-between">
          <span
            className="inline-block rounded-full px-2 py-0.5 text-xs font-medium"
            style={{
              backgroundColor: `${statusDisplay.color}20`,
              color: statusDisplay.color,
            }}
          >
            {statusDisplay.label}
          </span>
          {season.status === 'regular' && (
            <span className="text-sm font-semibold px-3 py-1 rounded-md bg-primary/10 text-primary">
              Week {season.currentWeek}
            </span>
          )}
        </CardDescription>
      </CardHeader>
      <CardContent>
        <div className="space-y-4">
          {/* Season Progress Bar */}
          <div>
            <div className="flex justify-between items-center mb-1">
              <span className="text-sm text-muted-foreground">
                Week {season.currentWeek} of {season.totalWeeks}
              </span>
              <span className="text-sm font-medium">{progressPercentage}%</span>
            </div>
            <div className="h-2 rounded-full bg-muted overflow-hidden">
              <div
                className="h-full rounded-full transition-all duration-500"
                style={{
                  width: `${progressPercentage}%`,
                  backgroundColor: teamPrimaryColor,
                }}
              />
            </div>
          </div>

          {/* Team Record */}
          {teamStats && (
            <>
              <div className="grid grid-cols-4 gap-2 text-center">
                <div className="rounded-lg bg-background/50 p-2">
                  <p className="text-xl font-bold text-green-500">{teamStats.wins}</p>
                  <p className="text-xs text-muted-foreground">Wins</p>
                </div>
                <div className="rounded-lg bg-background/50 p-2">
                  <p className="text-xl font-bold text-red-500">{teamStats.losses}</p>
                  <p className="text-xs text-muted-foreground">Losses</p>
                </div>
                <div className="rounded-lg bg-background/50 p-2">
                  <p className="text-xl font-bold text-muted-foreground">{teamStats.ties}</p>
                  <p className="text-xs text-muted-foreground">Ties</p>
                </div>
                <div className="rounded-lg bg-background/50 p-2">
                  <p className="text-xl font-bold" style={{ color: teamPrimaryColor }}>
                    {calculateWinPercentage(teamStats.wins, teamStats.losses, teamStats.ties)}
                  </p>
                  <p className="text-xs text-muted-foreground">PCT</p>
                </div>
              </div>

              {/* Points */}
              <div className="grid grid-cols-2 gap-3">
                <div className="rounded-lg border p-3">
                  <div className="flex items-center gap-2 mb-1">
                    <Target className="h-4 w-4 text-green-500" />
                    <span className="text-xs text-muted-foreground">Points For</span>
                  </div>
                  <p className="text-lg font-bold">{teamStats.pointsFor}</p>
                </div>
                <div className="rounded-lg border p-3">
                  <div className="flex items-center gap-2 mb-1">
                    <Target className="h-4 w-4 text-red-500" />
                    <span className="text-xs text-muted-foreground">Points Against</span>
                  </div>
                  <p className="text-lg font-bold">{teamStats.pointsAgainst}</p>
                </div>
              </div>

              {/* Rankings */}
              {(teamStats.divisionRank || teamStats.conferenceRank) && (
                <div className="grid grid-cols-2 gap-3">
                  {teamStats.divisionRank && (
                    <div className="rounded-lg bg-background/50 p-3 text-center">
                      <div className="flex items-center justify-center gap-1 mb-1">
                        <Trophy className="h-4 w-4" style={{ color: teamPrimaryColor }} />
                      </div>
                      <p className="text-lg font-bold">
                        {teamStats.divisionRank}
                        <span className="text-xs text-muted-foreground">
                          {teamStats.divisionRank === 1
                            ? 'st'
                            : teamStats.divisionRank === 2
                              ? 'nd'
                              : teamStats.divisionRank === 3
                                ? 'rd'
                                : 'th'}
                        </span>
                      </p>
                      <p className="text-xs text-muted-foreground">Division</p>
                    </div>
                  )}
                  {teamStats.conferenceRank && (
                    <div className="rounded-lg bg-background/50 p-3 text-center">
                      <div className="flex items-center justify-center gap-1 mb-1">
                        <Trophy className="h-4 w-4 text-muted-foreground" />
                      </div>
                      <p className="text-lg font-bold">
                        {teamStats.conferenceRank}
                        <span className="text-xs text-muted-foreground">
                          {teamStats.conferenceRank === 1
                            ? 'st'
                            : teamStats.conferenceRank === 2
                              ? 'nd'
                              : teamStats.conferenceRank === 3
                                ? 'rd'
                                : 'th'}
                        </span>
                      </p>
                      <p className="text-xs text-muted-foreground">Conference</p>
                    </div>
                  )}
                </div>
              )}
            </>
          )}

          {/* No stats available */}
          {!teamStats && (
            <div className="text-center py-4">
              <Clock className="h-8 w-8 mx-auto mb-2 text-muted-foreground" />
              <p className="text-sm text-muted-foreground">No games played yet this season</p>
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );
}

export default SeasonProgress;
