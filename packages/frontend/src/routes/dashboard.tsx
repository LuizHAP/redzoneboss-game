import * as React from 'react';
import { createFileRoute, Link, useNavigate } from '@tanstack/react-router';
import { Loader2, Home, LogOut } from 'lucide-react';
import { API_BASE_URL } from '@endzone/shared/constants/app';
import { useFranchise } from '@/lib/franchise';
import { Button } from '@/components/ui/button';
import { FranchiseOverview } from '@/components/dashboard/FranchiseOverview';
import { RosterSummary } from '@/components/dashboard/RosterSummary';
import { SalaryCapStatus } from '@/components/dashboard/SalaryCapStatus';
import { SeasonProgress } from '@/components/dashboard/SeasonProgress';
import { QuickActions } from '@/components/dashboard/QuickActions';

export const Route = createFileRoute('/dashboard')({
  component: DashboardPage,
});

interface Player {
  id: string;
  firstName: string;
  lastName: string;
  position: string;
  number: number;
  age: number;
  overallRating: number;
  salary: number;
  contractYears: number;
}

interface Stadium {
  id: string;
  name: string;
  city: string;
  state: string;
  capacity: number;
  surfaceType?: string;
  roofType?: string;
}

interface Season {
  id: string;
  year: number;
  name: string;
  status: 'upcoming' | 'preseason' | 'regular' | 'playoffs' | 'completed';
  currentWeek: number;
  totalWeeks: number;
}

interface TeamStats {
  wins: number;
  losses: number;
  ties: number;
  pointsFor: number;
  pointsAgainst: number;
  divisionRank?: number;
  conferenceRank?: number;
}

interface Game {
  id: string;
  homeTeamId: string;
  awayTeamId: string;
  week: number;
  status: 'scheduled' | 'in_progress' | 'completed' | 'postponed';
}

function DashboardPage() {
  const navigate = useNavigate();
  const { selectedFranchise, isLoading: isFranchiseLoading, clearFranchise } = useFranchise();

  const [roster, setRoster] = React.useState<Player[]>([]);
  const [stadium, setStadium] = React.useState<Stadium | null>(null);
  const [season, setSeason] = React.useState<Season | null>(null);
  const [teamStats, setTeamStats] = React.useState<TeamStats | null>(null);
  const [nextGame, setNextGame] = React.useState<Game | null>(null);
  const [isLoadingData, setIsLoadingData] = React.useState(true);

  // Redirect to franchise selection if no franchise selected
  React.useEffect(() => {
    if (!isFranchiseLoading && !selectedFranchise) {
      navigate({ to: '/franchise', search: {} });
    }
  }, [isFranchiseLoading, selectedFranchise, navigate]);

  // Fetch team data
  React.useEffect(() => {
    if (!selectedFranchise) return;

    const fetchTeamData = async () => {
      setIsLoadingData(true);
      try {
        const [rosterResponse, teamResponse] = await Promise.all([
          fetch(`${API_BASE_URL}/franchises/${selectedFranchise.id}/roster`),
          fetch(`${API_BASE_URL}/franchises/${selectedFranchise.id}`),
        ]);

        if (rosterResponse.ok) {
          const rosterData = await rosterResponse.json();
          if (rosterData.success && rosterData.data.roster) {
            setRoster(rosterData.data.roster);
          }
        }

        if (teamResponse.ok) {
          const teamData = await teamResponse.json();
          if (teamData.success && teamData.data?.stadium) {
            setStadium(teamData.data.stadium);
          }
        }

        // Try to fetch season data (may not exist yet)
        try {
          const seasonResponse = await fetch(`${API_BASE_URL}/seasons/current`);
          if (seasonResponse.ok) {
            const seasonData = await seasonResponse.json();
            if (seasonData.success && seasonData.data) {
              const currentSeason = seasonData.data.season;
              setSeason(currentSeason);
              // Find team stats for the current franchise
              if (seasonData.data.teamStats) {
                const stats = seasonData.data.teamStats.find(
                  (s: { teamId: string }) => s.teamId === selectedFranchise.id
                );
                if (stats) {
                  setTeamStats(stats);
                }
              }

              // Fetch the next game for this team
              if (currentSeason && currentSeason.status === 'regular') {
                try {
                  const scheduleResponse = await fetch(
                    `${API_BASE_URL}/schedule/team/${selectedFranchise.id}?seasonId=${currentSeason.id}`
                  );
                  if (scheduleResponse.ok) {
                    const scheduleData = await scheduleResponse.json();
                    if (scheduleData.success && scheduleData.data?.games) {
                      // Find the first scheduled game
                      const scheduledGame = scheduleData.data.games.find(
                        (g: Game) => g.status === 'scheduled'
                      );
                      if (scheduledGame) {
                        setNextGame(scheduledGame);
                      }
                    }
                  }
                } catch (scheduleError) {
                  console.log('Schedule data not available:', scheduleError);
                }
              }
            }
          }
        } catch {
          // Season endpoint may not exist yet - that's okay
          console.log('Season data not available');
        }
      } catch (error) {
        console.error('Error fetching team data:', error);
      } finally {
        setIsLoadingData(false);
      }
    };

    fetchTeamData();
  }, [selectedFranchise]);

  const handleChangeFranchise = async () => {
    await clearFranchise();
    navigate({ to: '/franchise', search: { change: true } });
  };

  const handleManageRoster = () => {
    navigate({ to: '/roster' });
  };

  const handleViewSchedule = () => {
    navigate({ to: '/schedule' });
  };

  const handlePlayGame = () => {
    if (nextGame) {
      navigate({ to: '/game/$gameId', params: { gameId: nextGame.id } });
    } else {
      // If no next game, go to schedule
      navigate({ to: '/schedule' });
    }
  };

  const handleViewStandings = () => {
    navigate({ to: '/standings' });
  };

  // Loading state
  if (isFranchiseLoading || !selectedFranchise) {
    return (
      <div className="page">
        <main className="page-content">
          <div className="loading">
            <Loader2 className="h-10 w-10 animate-spin text-primary" />
          </div>
        </main>
      </div>
    );
  }

  return (
    <div className="page" data-testid="dashboard-page">
      {/* Header with team colors */}
      <header
        className="page-header relative overflow-hidden"
        style={{
          background: `linear-gradient(135deg, ${selectedFranchise.primaryColor}30 0%, ${selectedFranchise.secondaryColor}15 100%)`,
          borderBottom: `3px solid ${selectedFranchise.primaryColor}`,
        }}
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            {/* Team Logo */}
            <div
              className="flex h-16 w-16 sm:h-20 sm:w-20 items-center justify-center rounded-xl text-2xl sm:text-3xl font-bold shadow-lg shrink-0"
              style={{
                backgroundColor: selectedFranchise.primaryColor,
                color: selectedFranchise.secondaryColor,
              }}
            >
              {selectedFranchise.logoUrl ? (
                <img
                  src={selectedFranchise.logoUrl}
                  alt={`${selectedFranchise.city} ${selectedFranchise.name} logo`}
                  className="h-full w-full object-contain rounded-xl"
                />
              ) : (
                selectedFranchise.abbreviation
              )}
            </div>

            {/* Team Info */}
            <div>
              <h1
                className="page-title"
                style={{ color: selectedFranchise.primaryColor }}
              >
                {selectedFranchise.city} {selectedFranchise.name}
              </h1>
              <div className="flex items-center gap-2 mt-1">
                <span
                  className="rounded-full px-2 py-0.5 text-xs font-medium"
                  style={{
                    backgroundColor:
                      selectedFranchise.conference === 'AFC'
                        ? 'rgba(220, 53, 69, 0.2)'
                        : 'rgba(0, 123, 255, 0.2)',
                    color: selectedFranchise.conference === 'AFC' ? '#dc3545' : '#007bff',
                  }}
                >
                  {selectedFranchise.conference}
                </span>
                <span className="text-sm text-muted-foreground">
                  {selectedFranchise.division} Division
                </span>
              </div>
            </div>
          </div>

          {/* Actions */}
          <div className="flex flex-wrap gap-2">
            <Link to="/">
              <Button variant="ghost" size="sm">
                <Home className="h-4 w-4 mr-1" />
                Home
              </Button>
            </Link>
            <Button
              variant="outline"
              size="sm"
              onClick={handleChangeFranchise}
            >
              <LogOut className="h-4 w-4 mr-1" />
              Change Team
            </Button>
          </div>
        </div>
      </header>

      <main className="page-content">
        {isLoadingData ? (
          <div className="flex justify-center py-10">
            <Loader2 className="h-8 w-8 animate-spin text-primary" />
          </div>
        ) : (
          <div className="grid gap-4 sm:gap-6 md:grid-cols-2 lg:grid-cols-3">
            {/* Quick Actions - Full Width */}
            <QuickActions
              teamPrimaryColor={selectedFranchise.primaryColor}
              teamSecondaryColor={selectedFranchise.secondaryColor}
              onPlayGame={nextGame ? handlePlayGame : undefined}
              onViewSchedule={handleViewSchedule}
              onViewStandings={handleViewStandings}
              onManageRoster={handleManageRoster}
            />

            {/* Franchise Overview */}
            <FranchiseOverview
              franchise={selectedFranchise}
              stadium={stadium}
              rosterCount={roster.length}
            />

            {/* Season Progress */}
            <SeasonProgress
              season={season}
              teamStats={teamStats}
              teamPrimaryColor={selectedFranchise.primaryColor}
              teamSecondaryColor={selectedFranchise.secondaryColor}
            />

            {/* Salary Cap Status */}
            <SalaryCapStatus
              roster={roster}
              teamPrimaryColor={selectedFranchise.primaryColor}
              teamSecondaryColor={selectedFranchise.secondaryColor}
            />

            {/* Roster Summary - Takes 2 columns */}
            <RosterSummary
              roster={roster}
              teamPrimaryColor={selectedFranchise.primaryColor}
              teamSecondaryColor={selectedFranchise.secondaryColor}
            />
          </div>
        )}
      </main>
    </div>
  );
}
