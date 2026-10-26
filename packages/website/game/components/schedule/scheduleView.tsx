import { Loader2, Calendar, AlertCircle, Trophy, Play } from 'lucide-react';
import { useRouter } from 'next/navigation';
import * as React from 'react';

import { GameCard } from './gameCard';
import { WeekSelector } from './weekSelector';

import { Alert, AlertDescription } from '@game/components/ui/alert/alert';
import { Button } from '@game/components/ui/button/button';
import { Card, CardContent, CardHeader, CardTitle } from '@game/components/ui/card/card';
import { developmentToolsEnabled } from '@game/lib/developmentTools';
import { useTeamTextColor } from '@game/lib/teamColor/useTeamTextColor';
import { gamePaths } from '@game/navigation/gamePaths';
import { createSeason } from '@game/server/actions/season/createSeason';
import type { ScheduleGame } from '@game/server/data/schedule/types';
import type { CurrentSeason } from '@game/server/data/season/types';

interface ScheduleViewProps {
  season: CurrentSeason | null;
  selectedWeek: number;
  games: ScheduleGame[];
  teamId?: string;
  teamPrimaryColor?: string;
  teamSecondaryColor?: string;
}

export function ScheduleView({
  season,
  selectedWeek,
  games,
  teamId,
  teamPrimaryColor = '#3b82f6',
  teamSecondaryColor: _teamSecondaryColor = '#1e40af',
}: ScheduleViewProps) {
  const teamText = useTeamTextColor();
  // Prevent unused variable warning (reserved for future use)
  void _teamSecondaryColor;
  const router = useRouter();
  const [isChangingWeek, startWeekChange] = React.useTransition();
  const [shownWeek, showWeek] = React.useOptimistic(selectedWeek);
  const [error, setError] = React.useState<string | null>(null);
  const [isGenerating, setIsGenerating] = React.useState(false);

  const handleWeekChange = (week: number) => {
    startWeekChange(() => {
      showWeek(week);
      router.push(`${gamePaths.schedule}?week=${week}`, { scroll: false });
    });
  };

  const handleCreateSeason = async () => {
    setIsGenerating(true);
    try {
      const result = await createSeason();
      if (!result.ok) {
        setError('Failed to create season');
      }
    } catch (err) {
      setError('Failed to create season');
      console.error('Error creating season:', err);
    } finally {
      setIsGenerating(false);
    }
  };

  // No season or upcoming season state
  if (!season || season.status === 'upcoming') {
    return (
      <Card data-testid="schedule-view">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Calendar className="h-5 w-5" />
            Season Schedule
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="text-center py-10">
            <div
              className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full"
              style={{ backgroundColor: `${teamPrimaryColor}15` }}
            >
              <Trophy
                className="h-8 w-8"
                style={{ color: teamText(teamPrimaryColor, undefined, 0.08) }}
              />
            </div>
            <p className="text-lg font-semibold mb-2">
              {!season ? 'No Active Season' : 'Season Not Started'}
            </p>
            <p className="text-muted-foreground mb-6">
              {!season
                ? 'Start a new season to generate a 16-game schedule for all teams.'
                : 'Generate the schedule to start the season with games for all teams.'}
            </p>
            {developmentToolsEnabled() && (
              <Button
                onClick={() => {
                  void handleCreateSeason();
                }}
                disabled={isGenerating}
                style={{ backgroundColor: teamPrimaryColor }}
              >
                {isGenerating ? (
                  <>
                    <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                    Creating Season...
                  </>
                ) : (
                  <>
                    <Play className="h-4 w-4 mr-2" />
                    {!season ? 'Start New Season' : 'Generate Schedule'}
                  </>
                )}
              </Button>
            )}
          </div>
        </CardContent>
      </Card>
    );
  }

  const scheduledGamesCount = games.filter((g) => g.status === 'scheduled').length;
  const userGames = teamId
    ? games.filter((g) => g.homeTeamId === teamId || g.awayTeamId === teamId)
    : [];

  return (
    <div className="space-y-4" data-testid="schedule-view">
      {/* Header */}
      <Card>
        <CardHeader className="pb-3">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <CardTitle className="flex items-center gap-2">
                <Calendar className="h-5 w-5" style={{ color: teamText(teamPrimaryColor) }} />
                {season.name}
              </CardTitle>
              <p className="text-sm text-muted-foreground mt-1">
                {season.status === 'regular' && `Regular Season - Week ${season.currentWeek}`}
                {season.status === 'playoffs' && 'Playoffs'}
                {season.status === 'completed' && 'Season Complete'}
              </p>
            </div>
            <WeekSelector
              currentWeek={season.currentWeek}
              totalWeeks={season.status === 'regular' ? season.totalWeeks : season.totalWeeks + 4}
              regularWeeks={season.totalWeeks}
              selectedWeek={shownWeek}
              onWeekChange={handleWeekChange}
              teamPrimaryColor={teamPrimaryColor}
            />
          </div>
        </CardHeader>
      </Card>

      {/* Error State */}
      {error && (
        <Alert variant="destructive">
          <AlertCircle className="h-4 w-4" />
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}

      {/* Loading State */}
      {isChangingWeek && (
        <div className="flex justify-center py-10">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
        </div>
      )}

      {/* Games Grid */}
      {!isChangingWeek && !error && (
        <>
          {/* Info Bar */}
          {scheduledGamesCount > 0 && (
            <div className="flex items-center justify-between">
              <p className="text-sm text-muted-foreground">
                {games.length} games this week
                {userGames.length > 0 && ` • Your team has ${userGames.length} game(s)`}
              </p>
              <p className="text-xs text-muted-foreground">Other games progress while you play</p>
            </div>
          )}

          {/* User's Games First */}
          {userGames.length > 0 && (
            <div className="space-y-3">
              <h3 className="text-sm font-semibold text-muted-foreground uppercase tracking-wider">
                Your Games
              </h3>
              <div className="grid gap-4 md:grid-cols-2">
                {userGames.map((game) => (
                  <GameCard
                    key={game.id}
                    game={game}
                    {...(teamId !== undefined ? { userTeamId: teamId } : {})}
                  />
                ))}
              </div>
            </div>
          )}

          {/* All Other Games */}
          {games.length > 0 && (
            <div className="space-y-3">
              {userGames.length > 0 && (
                <h3 className="text-sm font-semibold text-muted-foreground uppercase tracking-wider">
                  Other Games
                </h3>
              )}
              <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                {games
                  .filter((g) => !teamId || (g.homeTeamId !== teamId && g.awayTeamId !== teamId))
                  .map((game) => (
                    <GameCard
                      key={game.id}
                      game={game}
                      {...(teamId !== undefined ? { userTeamId: teamId } : {})}
                    />
                  ))}
              </div>
            </div>
          )}

          {/* No Games */}
          {games.length === 0 && (
            <Card>
              <CardContent className="py-10 text-center">
                <Calendar className="h-12 w-12 mx-auto mb-4 text-muted-foreground" />
                <p className="text-lg font-semibold">No Games Scheduled</p>
                <p className="text-muted-foreground">There are no games scheduled for this week.</p>
              </CardContent>
            </Card>
          )}
        </>
      )}
    </div>
  );
}

export default ScheduleView;
