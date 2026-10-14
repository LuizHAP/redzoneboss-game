'use client';

import { API_BASE_URL } from '@endzone/shared/constants/app';
import { Loader2, ShieldAlert } from 'lucide-react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { useState, useEffect, useMemo } from 'react';

import {
  FranchiseFilters,
  type Conference,
  type Division,
} from '@game/components/franchise/franchiseFilters';
import { TeamCard } from '@game/components/franchise/teamCard';
import { TeamDetailsModal, type TeamDetails } from '@game/components/franchise/teamDetailsModal';
import { Alert, AlertDescription } from '@game/components/ui/alert/alert';
import { Button } from '@game/components/ui/button/button';
import {
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent,
} from '@game/components/ui/card/card';
import { useAuth } from '@game/lib/auth';
import { useFranchise } from '@game/lib/franchise';
import { useTeamTextColor } from '@game/lib/teamColor/useTeamTextColor';
import { gamePaths, loginWithReturnUrl } from '@game/navigation/gamePaths';

interface Team {
  id: string;
  name: string;
  city: string;
  abbreviation: string;
  conference: 'AFC' | 'NFC';
  division: 'North' | 'South' | 'East' | 'West';
  logoUrl?: string;
  primaryColor: string;
  secondaryColor: string;
  stadiumId: string;
}

interface Player {
  id: string;
  firstName: string;
  lastName: string;
  position: string;
  number: number;
  overallRating: number;
}

// The page header's bg-black/20 over each theme's page
const PAGE_HEADER = { light: '#cccccc', dark: '#0a0a0a' };

export function FranchiseScreen() {
  const teamText = useTeamTextColor();
  const router = useRouter();
  const change = useSearchParams().get('change') === 'true';
  const { user, isLoading: authLoading, isConfigured } = useAuth();
  const {
    selectFranchise,
    hasSelectedFranchise,
    selectedFranchise,
    isLoading: isFranchiseLoading,
    isAuthenticated,
  } = useFranchise();

  // Track if user wants to change their franchise
  const [isChangingFranchise, setIsChangingFranchise] = useState(change);

  // Update isChangingFranchise when URL param changes
  useEffect(() => {
    if (change) {
      setIsChangingFranchise(true);
    }
  }, [change]);

  // Redirect to dashboard if franchise already selected and not changing
  useEffect(() => {
    if (!isFranchiseLoading && hasSelectedFranchise && !isChangingFranchise && isAuthenticated) {
      router.push(gamePaths.dashboard);
    }
  }, [isFranchiseLoading, hasSelectedFranchise, isChangingFranchise, isAuthenticated, router]);

  // Determine if user needs to login
  const requiresAuth = isConfigured && !authLoading && !user;

  // State for teams data
  const [teams, setTeams] = useState<Team[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Filter state
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedConference, setSelectedConference] = useState<Conference>('all');
  const [selectedDivision, setSelectedDivision] = useState<Division>('all');

  // Modal state
  const [selectedTeamId, setSelectedTeamId] = useState<string | null>(null);
  const [teamDetails, setTeamDetails] = useState<TeamDetails | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isLoadingDetails, setIsLoadingDetails] = useState(false);

  // Fetch all teams on mount
  useEffect(() => {
    const fetchTeams = async () => {
      try {
        setIsLoading(true);
        const response = await fetch(`${API_BASE_URL}/franchises`);

        if (!response.ok) {
          throw new Error('Failed to fetch teams');
        }

        const data = await response.json();

        if (data.success && data.data.franchises) {
          setTeams(data.data.franchises);
        } else {
          throw new Error('Invalid response format');
        }
      } catch (err) {
        console.error('Error fetching teams:', err);
        setError(err instanceof Error ? err.message : 'An error occurred');
      } finally {
        setIsLoading(false);
      }
    };

    fetchTeams().catch((err) =>
      setError(err instanceof Error ? err.message : 'Failed to load teams')
    );
  }, []);

  // Filter teams based on search and filters
  const filteredTeams = useMemo(() => {
    return teams.filter((team) => {
      // Search filter
      if (searchQuery) {
        const query = searchQuery.toLowerCase();
        const matchesSearch =
          team.name.toLowerCase().includes(query) ||
          team.city.toLowerCase().includes(query) ||
          team.abbreviation.toLowerCase().includes(query);
        if (!matchesSearch) return false;
      }

      // Conference filter
      if (selectedConference !== 'all' && team.conference !== selectedConference) {
        return false;
      }

      // Division filter
      if (selectedDivision !== 'all' && team.division !== selectedDivision) {
        return false;
      }

      return true;
    });
  }, [teams, searchQuery, selectedConference, selectedDivision]);

  // Group teams by conference and division for organized display
  const groupedTeams = useMemo(() => {
    const grouped: Record<string, Record<string, Team[]>> = {
      AFC: { North: [], South: [], East: [], West: [] },
      NFC: { North: [], South: [], East: [], West: [] },
    };

    filteredTeams.forEach((team) => {
      const divisionTeams = grouped[team.conference]?.[team.division];
      if (divisionTeams) {
        divisionTeams.push(team);
      }
    });

    return grouped;
  }, [filteredTeams]);

  // Fetch team details when a team is selected
  const handleTeamClick = async (teamId: string) => {
    setSelectedTeamId(teamId);
    setIsModalOpen(true);
    setIsLoadingDetails(true);

    try {
      // Fetch team details with stadium info
      const [teamResponse, rosterResponse] = await Promise.all([
        fetch(`${API_BASE_URL}/franchises/${teamId}`),
        fetch(`${API_BASE_URL}/franchises/${teamId}/roster`),
      ]);

      if (!teamResponse.ok) {
        throw new Error('Failed to fetch team details');
      }

      const teamData = await teamResponse.json();
      let roster: Player[] = [];

      if (rosterResponse.ok) {
        const rosterData = await rosterResponse.json();
        if (rosterData.success && rosterData.data.roster) {
          roster = rosterData.data.roster;
        }
      }

      if (teamData.success && teamData.data) {
        const team = teamData.data;
        setTeamDetails({
          id: team.id,
          name: team.name,
          city: team.city,
          abbreviation: team.abbreviation,
          conference: team.conference,
          division: team.division,
          primaryColor: team.primaryColor,
          secondaryColor: team.secondaryColor,
          ...(team.logoUrl != null ? { logoUrl: team.logoUrl } : {}),
          stadium: team.stadium,
          roster,
          // Stats would come from a separate endpoint if available
        });
      }
    } catch (err) {
      console.error('Error fetching team details:', err);
      setTeamDetails(null);
    } finally {
      setIsLoadingDetails(false);
    }
  };

  // Handle franchise selection
  const handleSelectFranchise = async (teamId: string) => {
    const team = teams.find((t) => t.id === teamId);
    if (team) {
      console.log(
        '[Franchise] Selecting franchise:',
        team.city,
        team.name,
        'User authenticated:',
        isAuthenticated,
        'User ID:',
        user?.id
      );
      try {
        // Save the selected franchise to context (persists to database)
        await selectFranchise({
          id: team.id,
          name: team.name,
          city: team.city,
          abbreviation: team.abbreviation,
          conference: team.conference,
          division: team.division,
          primaryColor: team.primaryColor,
          secondaryColor: team.secondaryColor,
          ...(team.logoUrl != null ? { logoUrl: team.logoUrl } : {}),
        });

        console.log('[Franchise] Franchise selected successfully, navigating to dashboard');
        // Close modal and navigate to dashboard
        setIsModalOpen(false);
        router.push(gamePaths.dashboard);
      } catch (error) {
        console.error('[Franchise] Error selecting franchise:', error);
        // Don't navigate if there was an error
      }
    } else {
      console.error('[Franchise] Team not found for ID:', teamId);
    }
  };

  const handleCloseModal = () => {
    setIsModalOpen(false);
    setSelectedTeamId(null);
    setTeamDetails(null);
  };

  // Render loading state
  if (isLoading || authLoading) {
    return (
      <div className="page">
        <header className="page-header">
          <h1 className="page-title">Select Your Franchise</h1>
        </header>
        <main className="page-content">
          <div className="loading">
            <Loader2 className="h-10 w-10 animate-spin text-primary" />
          </div>
        </main>
      </div>
    );
  }

  // Render authentication required state
  if (requiresAuth) {
    return (
      <div className="page" data-testid="franchise-page">
        <header className="page-header">
          <h1 className="page-title">Select Your Franchise</h1>
        </header>
        <main className="page-content">
          <Card className="max-w-md mx-auto">
            <CardHeader className="text-center">
              <div className="flex justify-center mb-4">
                <ShieldAlert className="h-12 w-12 text-muted-foreground" />
              </div>
              <CardTitle>Sign In Required</CardTitle>
              <CardDescription>
                You must be signed in to select and manage a franchise. Your franchise selection
                will be saved to your account.
              </CardDescription>
            </CardHeader>
            <CardContent className="flex flex-col gap-4 items-center">
              <Link href={loginWithReturnUrl(gamePaths.franchise)}>
                <Button variant="gradient">Sign In</Button>
              </Link>
              <p className="text-sm text-muted-foreground">
                Don't have an account?{' '}
                <Link href={gamePaths.signup} className="text-primary hover:underline font-medium">
                  Sign up
                </Link>
              </p>
              <Link href={gamePaths.site}>
                <Button variant="ghost" size="sm">
                  Back to Home
                </Button>
              </Link>
            </CardContent>
          </Card>
        </main>
      </div>
    );
  }

  // Render error state
  if (error) {
    return (
      <div className="page">
        <header className="page-header">
          <h1 className="page-title">Select Your Franchise</h1>
        </header>
        <main className="page-content">
          <Alert variant="destructive" className="mb-4">
            <AlertDescription>Error: {error}</AlertDescription>
          </Alert>
          <div className="flex flex-col sm:flex-row gap-4">
            <Button variant="outline" onClick={() => window.location.reload()}>
              Try Again
            </Button>
            <Link href={gamePaths.entry}>
              <Button variant="gradient">Back to Home</Button>
            </Link>
          </div>
        </main>
      </div>
    );
  }

  // Check if we should show grouped view (no search query, showing all)
  const showGroupedView =
    !searchQuery && selectedConference === 'all' && selectedDivision === 'all';

  return (
    <div className="page" data-testid="franchise-page">
      <header className="page-header">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <h1 className="page-title">
            {isChangingFranchise ? 'Change Your Franchise' : 'Select Your Franchise'}
          </h1>
          <div className="flex gap-2">
            {isChangingFranchise && (
              <Link href={gamePaths.dashboard}>
                <Button variant="ghost" size="sm">
                  Cancel
                </Button>
              </Link>
            )}
            <Link href={gamePaths.entry}>
              <Button variant="outline" size="sm">
                Back to Home
              </Button>
            </Link>
          </div>
        </div>
        <p className="text-sm sm:text-base text-muted-foreground mt-2">
          {isChangingFranchise && selectedFranchise ? (
            <>
              Currently managing the{' '}
              <span
                style={{
                  color: teamText(selectedFranchise.primaryColor, PAGE_HEADER),
                  fontWeight: 600,
                }}
              >
                {selectedFranchise.city} {selectedFranchise.name}
              </span>
              . Select a new team below.
            </>
          ) : (
            'Choose your NFL team and begin your journey to the Super Bowl.'
          )}
        </p>
      </header>

      <main className="page-content">
        {/* Filters */}
        <div data-tutorial-target="franchise-filters">
          <FranchiseFilters
            searchQuery={searchQuery}
            onSearchChange={setSearchQuery}
            selectedConference={selectedConference}
            onConferenceChange={setSelectedConference}
            selectedDivision={selectedDivision}
            onDivisionChange={setSelectedDivision}
            totalCount={teams.length}
            filteredCount={filteredTeams.length}
          />
        </div>

        {/* Teams Display */}
        {filteredTeams.length === 0 ? (
          <div className="mt-8 text-center">
            <p className="text-base sm:text-lg text-muted-foreground">
              No teams match your search criteria.
            </p>
            <Button
              variant="link"
              onClick={() => {
                setSearchQuery('');
                setSelectedConference('all');
                setSelectedDivision('all');
              }}
              className="mt-2"
            >
              Clear all filters
            </Button>
          </div>
        ) : showGroupedView ? (
          // Grouped view by conference and division
          <div className="mt-6 sm:mt-8 space-y-8 sm:space-y-10">
            {(['AFC', 'NFC'] as const).map((conference) => (
              <div key={conference} data-tutorial-target="conference-section">
                <h2
                  className="mb-3 sm:mb-4 text-xl sm:text-2xl font-bold"
                  style={{
                    color: conference === 'AFC' ? '#dc3545' : '#007bff',
                  }}
                >
                  {conference === 'AFC'
                    ? 'American Football Conference'
                    : 'National Football Conference'}
                </h2>
                <div className="space-y-4 sm:space-y-6">
                  {(['North', 'South', 'East', 'West'] as const).map((division) => {
                    const divisionTeams = groupedTeams[conference]?.[division];
                    if (!divisionTeams || divisionTeams.length === 0) return null;

                    return (
                      <div
                        key={`${conference}-${division}`}
                        data-tutorial-target="division-section"
                      >
                        <h3 className="mb-2 sm:mb-3 text-base sm:text-lg font-medium text-muted-foreground">
                          {conference} {division}
                        </h3>
                        <div
                          className="grid gap-3 sm:gap-4 grid-cols-1 sm:grid-cols-2 lg:grid-cols-4"
                          data-testid={`division-${conference}-${division}`}
                        >
                          {divisionTeams.map((team) => (
                            <div key={team.id} data-tutorial-target="team-card">
                              <TeamCard
                                {...team}
                                isSelected={selectedTeamId === team.id}
                                onClick={() => {
                                  void handleTeamClick(team.id);
                                }}
                              />
                            </div>
                          ))}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        ) : (
          // Flat grid view for filtered results
          <div
            className="mt-6 sm:mt-8 grid gap-3 sm:gap-4 grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4"
            data-testid="teams-grid"
          >
            {filteredTeams.map((team) => (
              <div key={team.id} data-tutorial-target="team-card">
                <TeamCard
                  {...team}
                  isSelected={selectedTeamId === team.id}
                  onClick={() => {
                    void handleTeamClick(team.id);
                  }}
                />
              </div>
            ))}
          </div>
        )}
      </main>

      {/* Team Details Modal */}
      <div data-tutorial-target="team-details-modal">
        <TeamDetailsModal
          team={teamDetails}
          isOpen={isModalOpen}
          isLoading={isLoadingDetails}
          onClose={handleCloseModal}
          onSelect={(teamId) => {
            void handleSelectFranchise(teamId);
          }}
        />
      </div>
    </div>
  );
}
