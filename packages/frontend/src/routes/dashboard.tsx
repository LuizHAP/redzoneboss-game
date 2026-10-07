import { API_BASE_URL } from '@endzone/shared/constants/app';
import { createFileRoute, useNavigate } from '@tanstack/react-router';
import { Loader2, LogOut, Wrench } from 'lucide-react';
import React, { useState, useEffect } from 'react';

import { FranchiseOverview } from '@/components/dashboard/franchiseOverview';
import { QuickActions } from '@/components/dashboard/quickActions';
import { RosterSummary } from '@/components/dashboard/rosterSummary';
import { SalaryCapStatus } from '@/components/dashboard/salaryCapStatus';
import { SeasonProgress } from '@/components/dashboard/seasonProgress';
import { ContextualTooltip } from '@/components/onboarding/contextualTooltip';
import { Button } from '@/components/ui/button/button';
import { useSalaryCap } from '@/hooks/useSalaryCap/useSalaryCap';
import { useFranchise } from '@/lib/franchise';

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

interface OpponentInfo {
  id: string;
  name: string;
  city: string;
  abbreviation: string;
}

function DashboardPage() {
  const navigate = useNavigate();
  const { selectedFranchise, isLoading: isFranchiseLoading, clearFranchise } = useFranchise();

  const [roster, setRoster] = useState<Player[]>([]);
  const salaryCap = useSalaryCap(selectedFranchise?.id);
  const [stadium, setStadium] = useState<Stadium | null>(null);
  const [season, setSeason] = useState<Season | null>(null);
  const [teamStats, setTeamStats] = useState<TeamStats | null>(null);
  const [nextGame, setNextGame] = useState<Game | null>(null);
  const [opponent, setOpponent] = useState<OpponentInfo | null>(null);
  const [isHome, setIsHome] = useState<boolean>(false);
  const [isLoadingData, setIsLoadingData] = useState(true);

  // Redirect to franchise selection if no franchise selected
  useEffect(() => {
    if (!isFranchiseLoading && !selectedFranchise) {
      void navigate({ to: '/franchise', search: {} });
    }
  }, [isFranchiseLoading, selectedFranchise, navigate]);

  // Tutorial disabled - never show welcome modal
  useEffect(() => {
    // Ensure tutorial is marked as completed in localStorage
    localStorage.setItem('onboarding_completed', 'true');
  }, []);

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
          const seasonResponse = await fetch(`${API_BASE_URL}/schedule/season/current`);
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
              if (
                currentSeason &&
                (currentSeason.status === 'regular' || currentSeason.status === 'upcoming')
              ) {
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
                      const gameToUse =
                        scheduledGame ||
                        scheduleData.data.games.find(
                          (g: Game) => g.week === currentSeason.currentWeek
                        );

                      if (gameToUse) {
                        setNextGame(gameToUse);

                        // Fetch opponent team info
                        const isHomeTeam = gameToUse.homeTeamId === selectedFranchise.id;
                        const opponentId = isHomeTeam ? gameToUse.awayTeamId : gameToUse.homeTeamId;
                        setIsHome(isHomeTeam);

                        try {
                          const opponentResponse = await fetch(
                            `${API_BASE_URL}/franchises/${opponentId}`
                          );
                          if (opponentResponse.ok) {
                            const opponentData = await opponentResponse.json();
                            if (opponentData.success && opponentData.data) {
                              setOpponent({
                                id: opponentData.data.id,
                                name: opponentData.data.name,
                                city: opponentData.data.city,
                                abbreviation: opponentData.data.abbreviation,
                              });
                            }
                          }
                        } catch (opponentError) {
                          console.log('Failed to fetch opponent info:', opponentError);
                        }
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

    fetchTeamData().catch((err) => console.error('Error fetching team data:', err));
  }, [selectedFranchise]);

  const handleChangeFranchise = async () => {
    await clearFranchise();
    void navigate({ to: '/franchise', search: { change: true } });
  };

  const handleManageRoster = () => {
    void navigate({ to: '/roster' });
  };

  const handleViewSchedule = () => {
    void navigate({ to: '/schedule' });
  };

  const handlePlayGame = () => {
    if (nextGame) {
      void navigate({ to: '/game/$gameId', params: { gameId: nextGame.id } });
    } else {
      // If no next game, go to schedule
      void navigate({ to: '/schedule' });
    }
  };

  const handleViewStandings = () => {
    void navigate({ to: '/standings' });
  };

  const handleStartSeason = async () => {
    if (!selectedFranchise) {
      console.error('Cannot start season: No franchise selected');
      return;
    }

    try {
      // Create season and pin it as the current season for this franchise
      const createResponse = await fetch(`${API_BASE_URL}/schedule/season`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ year: new Date().getFullYear(), setAsCurrent: true }),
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

      // Refresh all data by reloading the page to ensure consistency
      // This ensures all components get updated data including season, stats, and games
      window.location.reload();
    } catch (error) {
      console.error('Error starting season:', error);
      alert('Failed to start season. Please try again.');
    }
  };

  const handleResetSeason = async () => {
    if (
      !confirm(
        'Are you sure you want to reset the season? This will delete all games and team stats. This action cannot be undone.'
      )
    ) {
      return;
    }

    try {
      const response = await fetch(`${API_BASE_URL}/schedule/reset-season`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({}),
      });

      if (response.ok) {
        const data = await response.json();
        if (data.success) {
          alert('Season reset successfully! The page will now reload to reflect the changes.');
          window.location.reload();
        } else {
          alert(`Failed to reset season: ${data.message || 'Unknown error'}`);
        }
      } else {
        alert('Failed to reset season: Server error');
      }
    } catch (error) {
      console.error('Error resetting season:', error);
      alert('Failed to reset season: Network error');
    }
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
              <h1 className="page-title" style={{ color: selectedFranchise.primaryColor }}>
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
            <ContextualTooltip
              id="dashboard-quick-actions"
              content="Access your most important team management actions here. Play games, view schedules, and manage your roster."
              placement="bottom"
            >
              <div data-tutorial-target="quick-actions">
                <QuickActions
                  teamPrimaryColor={selectedFranchise.primaryColor}
                  teamSecondaryColor={selectedFranchise.secondaryColor}
                  {...(nextGame ? { onPlayGame: handlePlayGame } : {})}
                  onViewSchedule={handleViewSchedule}
                  onViewStandings={handleViewStandings}
                  onManageRoster={handleManageRoster}
                  onResetSeason={() => {
                    void handleResetSeason();
                  }}
                  nextGame={nextGame}
                  opponent={opponent}
                  isHome={isHome}
                />
              </div>
            </ContextualTooltip>

            {/* Franchise Overview */}
            <div data-tutorial-target="franchise-overview">
              <FranchiseOverview
                franchise={selectedFranchise}
                stadium={stadium}
                rosterCount={roster.length}
              />
            </div>

            {/* Season Progress */}
            <ContextualTooltip
              id="dashboard-season-progress"
              content="Track your season progress, wins and losses, and playoff position here."
              placement="right"
            >
              <div data-tutorial-target="season-progress">
                <SeasonProgress
                  season={season}
                  teamStats={teamStats}
                  teamPrimaryColor={selectedFranchise.primaryColor}
                  teamSecondaryColor={selectedFranchise.secondaryColor}
                  onStartSeason={() => {
                    void handleStartSeason();
                  }}
                />
              </div>
            </ContextualTooltip>

            {/* Salary Cap Status */}
            <ContextualTooltip
              id="dashboard-salary-cap"
              content="Monitor your team's salary cap usage. Stay under the cap to avoid penalties!"
              placement="right"
            >
              <div data-tutorial-target="salary-cap">
                <SalaryCapStatus
                  roster={roster}
                  {...(salaryCap !== undefined && { salaryCap })}
                  teamPrimaryColor={selectedFranchise.primaryColor}
                  teamSecondaryColor={selectedFranchise.secondaryColor}
                />
              </div>
            </ContextualTooltip>

            {/* Roster Summary - Takes 2 columns */}
            <ContextualTooltip
              id="dashboard-roster-summary"
              content="Quick overview of your roster by position. Click to manage individual players."
              placement="right"
            >
              <div data-tutorial-target="roster-summary">
                <RosterSummary
                  roster={roster}
                  teamPrimaryColor={selectedFranchise.primaryColor}
                  teamSecondaryColor={selectedFranchise.secondaryColor}
                />
              </div>
            </ContextualTooltip>
          </div>
        )}

        {/* Development Tools Section */}
        {!isLoadingData && (
          <div className="mt-8 p-4 rounded-lg bg-muted/30 border border-yellow-500/30">
            <div className="flex items-center gap-2 mb-3">
              <Wrench className="h-5 w-5 text-yellow-500" />
              <h2 className="text-lg font-bold text-yellow-500">Development Tools</h2>
            </div>
            <p className="text-sm text-muted-foreground mb-4">
              Tools for testing and development purposes
            </p>
            <div className="flex flex-wrap gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  void handleChangeFranchise();
                }}
                className="border-yellow-500/30 hover:border-yellow-500/50"
              >
                <LogOut className="h-4 w-4 mr-1" />
                Change Team
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  void handleResetSeason();
                }}
                className="border-red-500/30 hover:border-red-500/50 text-red-500 hover:text-red-400"
              >
                Reset Season
              </Button>
            </div>
          </div>
        )}
      </main>

      {/* Tutorial disabled - Welcome Modal removed */}
    </div>
  );
}
