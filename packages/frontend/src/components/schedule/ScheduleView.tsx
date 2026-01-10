import * as React from 'react';
import { Loader2, Calendar, AlertCircle, Trophy, Play } from 'lucide-react';
import { useLocation } from '@tanstack/react-router';
import { API_BASE_URL } from '@endzone/shared/constants/app';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { GameCard } from './GameCard';
import { WeekSelector } from './WeekSelector';

interface Team {
  id: string;
  name: string;
  city: string;
  abbreviation: string;
  conference: string;
  division: string;
  primaryColor: string;
  secondaryColor: string;
  logoUrl?: string;
}

interface Stadium {
  id: string;
  name: string;
  city: string;
}

interface Game {
  id: string;
  homeTeamId: string;
  awayTeamId: string;
  homeTeam: Team | null;
  awayTeam: Team | null;
  stadium?: Stadium | null;
  scheduledDate: string;
  week: number;
  status: 'scheduled' | 'in_progress' | 'completed' | 'postponed';
  homeScore: number;
  awayScore: number;
  quarter?: number;
  timeRemaining?: string;
}

interface Season {
  id: string;
  year: number;
  name: string;
  status: 'upcoming' | 'preseason' | 'regular' | 'playoffs' | 'completed';
  currentWeek: number;
  totalWeeks: number;
}

interface ScheduleViewProps {
  teamId?: string;
  teamPrimaryColor?: string;
  teamSecondaryColor?: string;
}

export function ScheduleView({
  teamId,
  teamPrimaryColor = '#3b82f6',
  teamSecondaryColor: _teamSecondaryColor = '#1e40af',
}: ScheduleViewProps) {
  // Prevent unused variable warning (reserved for future use)
  void _teamSecondaryColor;
  const location = useLocation();
  const [season, setSeason] = React.useState<Season | null>(null);
  const [games, setGames] = React.useState<Game[]>([]);
  const [selectedWeek, setSelectedWeek] = React.useState(1);
  const [isLoading, setIsLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);
  const [isGenerating, setIsGenerating] = React.useState(false);
  const [simulatingGameId, setSimulatingGameId] = React.useState<string | null>(null);

  // Fetch season data
  const fetchSeason = React.useCallback(async () => {
    try {
      const response = await fetch(`${API_BASE_URL}/schedule/season/current`);
      if (response.ok) {
        const data = await response.json();
        if (data.success && data.data.season) {
          setSeason(data.data.season);
          setSelectedWeek(data.data.season.currentWeek || 1);
        }
      }
    } catch (err) {
      console.error('Error fetching season:', err);
    }
  }, []);

  // Fetch games for selected week
  const fetchGames = React.useCallback(async () => {
    if (!season) {
      setIsLoading(false);
      return;
    }

    setIsLoading(true);
    setError(null);

    try {
      const response = await fetch(
        `${API_BASE_URL}/schedule/week/${selectedWeek}?seasonId=${season.id}`
      );

      if (!response.ok) {
        throw new Error('Failed to fetch games');
      }

      const data = await response.json();
      if (data.success) {
        setGames(data.data.games || []);
      }
    } catch (err) {
      setError('Failed to load schedule');
      console.error('Error fetching games:', err);
    } finally {
      setIsLoading(false);
    }
  }, [season, selectedWeek]);

  // Track last pathname to detect navigation changes
  const lastPathnameRef = React.useRef<string | null>(null);

  // Initial fetch
  React.useEffect(() => {
    fetchSeason();
    lastPathnameRef.current = location.pathname;
  }, [fetchSeason, location.pathname]);

  // Fetch games when season or week changes
  React.useEffect(() => {
    fetchGames();
  }, [fetchGames]);

  // Refresh data when navigating back to /schedule from another route
  React.useEffect(() => {
    const currentPath = location.pathname;
    const lastPath = lastPathnameRef.current;

    // If we're on /schedule and we came from a different route (like /game/*)
    if (currentPath === '/schedule' && lastPath && lastPath !== '/schedule') {
      console.log('[ScheduleView] Navigating back to schedule, refreshing data...');
      fetchSeason();
    }

    lastPathnameRef.current = currentPath;
  }, [location.pathname, fetchSeason]);

  // Also refresh when page comes into focus (user navigates back via browser back button)
  React.useEffect(() => {
    const handleFocus = () => {
      // Only refresh if we're on the schedule page
      if (location.pathname === '/schedule') {
        console.log('[ScheduleView] Page focused, refreshing data...');
        fetchSeason();
      }
    };

    window.addEventListener('focus', handleFocus);
    return () => {
      window.removeEventListener('focus', handleFocus);
    };
  }, [location.pathname, fetchSeason]);

  const handleCreateSeason = async () => {
    setIsGenerating(true);
    try {
      // Create season
      const createResponse = await fetch(`${API_BASE_URL}/schedule/season`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ year: new Date().getFullYear() }),
      });

      if (!createResponse.ok) {
        throw new Error('Failed to create season');
      }

      const createData = await createResponse.json();
      const newSeason = createData.data.season;

      // Generate schedule
      const generateResponse = await fetch(`${API_BASE_URL}/schedule/generate`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          seasonId: newSeason.id,
          startDate: new Date().toISOString(),
        }),
      });

      if (!generateResponse.ok) {
        throw new Error('Failed to generate schedule');
      }

      // Refresh season data
      const seasonResponse = await fetch(`${API_BASE_URL}/schedule/season/current`);
      if (seasonResponse.ok) {
        const seasonData = await seasonResponse.json();
        if (seasonData.success && seasonData.data.season) {
          setSeason(seasonData.data.season);
          setSelectedWeek(1);
        }
      }
    } catch (err) {
      setError('Failed to create season');
      console.error('Error creating season:', err);
    } finally {
      setIsGenerating(false);
    }
  };

  const handleSimulateGame = async (gameId: string) => {
    setSimulatingGameId(gameId);
    try {
      const response = await fetch(`${API_BASE_URL}/schedule/game/${gameId}/simulate`, {
        method: 'POST',
      });

      if (!response.ok) {
        throw new Error('Failed to simulate game');
      }

      // Refresh games
      const gamesResponse = await fetch(
        `${API_BASE_URL}/schedule/week/${selectedWeek}?seasonId=${season?.id}`
      );
      if (gamesResponse.ok) {
        const data = await gamesResponse.json();
        if (data.success) {
          setGames(data.data.games || []);
        }
      }
    } catch (err) {
      console.error('Error simulating game:', err);
    } finally {
      setSimulatingGameId(null);
    }
  };

  const handleSimulateAllGames = async () => {
    const scheduledGames = games.filter((g) => g.status === 'scheduled');
    for (const game of scheduledGames) {
      await handleSimulateGame(game.id);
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
          {isLoading ? (
            <div className="flex justify-center py-10">
              <Loader2 className="h-8 w-8 animate-spin text-primary" />
            </div>
          ) : (
            <div className="text-center py-10">
              <div
                className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full"
                style={{ backgroundColor: `${teamPrimaryColor}15` }}
              >
                <Trophy className="h-8 w-8" style={{ color: teamPrimaryColor }} />
              </div>
              <p className="text-lg font-semibold mb-2">
                {!season ? 'No Active Season' : 'Season Not Started'}
              </p>
              <p className="text-muted-foreground mb-6">
                {!season
                  ? 'Start a new season to generate a 16-game schedule for all teams.'
                  : 'Generate the schedule to start the season with games for all teams.'
                }
              </p>
              <Button
                onClick={handleCreateSeason}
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
            </div>
          )}
        </CardContent>
      </Card>
    );
  }

  const scheduledGamesCount = games.filter((g) => g.status === 'scheduled').length;
  const userGames = teamId ? games.filter((g) => g.homeTeamId === teamId || g.awayTeamId === teamId) : [];

  return (
    <div className="space-y-4" data-testid="schedule-view">
      {/* Header */}
      <Card>
        <CardHeader className="pb-3">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <CardTitle className="flex items-center gap-2">
                <Calendar className="h-5 w-5" style={{ color: teamPrimaryColor }} />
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
              totalWeeks={season.status === 'playoffs' ? 21 : 17}
              selectedWeek={selectedWeek}
              onWeekChange={setSelectedWeek}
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
      {isLoading && (
        <div className="flex justify-center py-10">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
        </div>
      )}

      {/* Games Grid */}
      {!isLoading && !error && (
        <>
          {/* Actions Bar */}
          {scheduledGamesCount > 0 && (
            <div className="flex items-center justify-between">
              <p className="text-sm text-muted-foreground">
                {games.length} games this week
                {userGames.length > 0 && ` • Your team has ${userGames.length} game(s)`}
              </p>
              <Button
                variant="outline"
                size="sm"
                onClick={handleSimulateAllGames}
                disabled={simulatingGameId !== null}
              >
                <Play className="h-4 w-4 mr-2" />
                Simulate All ({scheduledGamesCount})
              </Button>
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
                    userTeamId={teamId}
                    onSimulate={handleSimulateGame}
                    isSimulating={simulatingGameId === game.id}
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
                      userTeamId={teamId}
                      onSimulate={handleSimulateGame}
                      isSimulating={simulatingGameId === game.id}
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
                <p className="text-muted-foreground">
                  There are no games scheduled for this week.
                </p>
              </CardContent>
            </Card>
          )}
        </>
      )}
    </div>
  );
}

export default ScheduleView;
