import * as React from 'react';
import { createFileRoute, Link } from '@tanstack/react-router';
import { Loader2 } from 'lucide-react';
import { API_BASE_URL } from '@endzone/shared';
import {
  TeamCard,
  TeamDetailsModal,
  FranchiseFilters,
  type TeamDetails,
  type Conference,
  type Division,
} from '@/components/franchise';
import { Button, Alert, AlertDescription } from '@/components/ui';

export const Route = createFileRoute('/franchise')({
  component: FranchisePage,
});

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

function FranchisePage() {

  // State for teams data
  const [teams, setTeams] = React.useState<Team[]>([]);
  const [isLoading, setIsLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);

  // Filter state
  const [searchQuery, setSearchQuery] = React.useState('');
  const [selectedConference, setSelectedConference] = React.useState<Conference>('all');
  const [selectedDivision, setSelectedDivision] = React.useState<Division>('all');

  // Modal state
  const [selectedTeamId, setSelectedTeamId] = React.useState<string | null>(null);
  const [teamDetails, setTeamDetails] = React.useState<TeamDetails | null>(null);
  const [isModalOpen, setIsModalOpen] = React.useState(false);
  const [isLoadingDetails, setIsLoadingDetails] = React.useState(false);

  // Fetch all teams on mount
  React.useEffect(() => {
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

    fetchTeams();
  }, []);

  // Filter teams based on search and filters
  const filteredTeams = React.useMemo(() => {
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
  const groupedTeams = React.useMemo(() => {
    const grouped: Record<string, Record<string, Team[]>> = {
      AFC: { North: [], South: [], East: [], West: [] },
      NFC: { North: [], South: [], East: [], West: [] },
    };

    filteredTeams.forEach((team) => {
      if (grouped[team.conference] && grouped[team.conference][team.division]) {
        grouped[team.conference][team.division].push(team);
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
          logoUrl: team.logoUrl,
          stadium: team.stadium,
          roster: roster,
          // Stats would come from a separate endpoint if available
          stats: undefined,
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
  const handleSelectFranchise = (teamId: string) => {
    // For now, just log and close the modal
    // In a full implementation, this would save the selection and navigate
    console.log('Selected franchise:', teamId);
    setIsModalOpen(false);

    // Navigate to a game or dashboard page with the selected franchise
    // navigate({ to: '/game', search: { franchiseId: teamId } });

    // For demo, show an alert
    const team = teams.find((t) => t.id === teamId);
    if (team) {
      alert(`You selected the ${team.city} ${team.name}! (Navigation would happen here in the full app)`);
    }
  };

  const handleCloseModal = () => {
    setIsModalOpen(false);
    setSelectedTeamId(null);
    setTeamDetails(null);
  };

  // Render loading state
  if (isLoading) {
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
            <Button
              variant="outline"
              onClick={() => window.location.reload()}
            >
              Try Again
            </Button>
            <Link to="/">
              <Button variant="gradient">Back to Home</Button>
            </Link>
          </div>
        </main>
      </div>
    );
  }

  // Check if we should show grouped view (no search query, showing all)
  const showGroupedView = !searchQuery && selectedConference === 'all' && selectedDivision === 'all';

  return (
    <div className="page" data-testid="franchise-page">
      <header className="page-header">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <h1 className="page-title">Select Your Franchise</h1>
          <Link to="/">
            <Button variant="outline" size="sm">
              Back to Home
            </Button>
          </Link>
        </div>
        <p className="text-sm sm:text-base text-muted-foreground mt-2">
          Choose your NFL team and begin your journey to the Super Bowl.
        </p>
      </header>

      <main className="page-content">
        {/* Filters */}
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

        {/* Teams Display */}
        {filteredTeams.length === 0 ? (
          <div className="mt-8 text-center">
            <p className="text-base sm:text-lg text-muted-foreground">No teams match your search criteria.</p>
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
              <div key={conference}>
                <h2
                  className="mb-3 sm:mb-4 text-xl sm:text-2xl font-bold"
                  style={{
                    color: conference === 'AFC' ? '#dc3545' : '#007bff',
                  }}
                >
                  {conference === 'AFC' ? 'American Football Conference' : 'National Football Conference'}
                </h2>
                <div className="space-y-4 sm:space-y-6">
                  {(['North', 'South', 'East', 'West'] as const).map((division) => {
                    const divisionTeams = groupedTeams[conference][division];
                    if (divisionTeams.length === 0) return null;

                    return (
                      <div key={`${conference}-${division}`}>
                        <h3 className="mb-2 sm:mb-3 text-base sm:text-lg font-medium text-muted-foreground">
                          {conference} {division}
                        </h3>
                        <div
                          className="grid gap-3 sm:gap-4 grid-cols-1 sm:grid-cols-2 lg:grid-cols-4"
                          data-testid={`division-${conference}-${division}`}
                        >
                          {divisionTeams.map((team) => (
                            <TeamCard
                              key={team.id}
                              {...team}
                              isSelected={selectedTeamId === team.id}
                              onClick={() => handleTeamClick(team.id)}
                            />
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
              <TeamCard
                key={team.id}
                {...team}
                isSelected={selectedTeamId === team.id}
                onClick={() => handleTeamClick(team.id)}
              />
            ))}
          </div>
        )}
      </main>

      {/* Team Details Modal */}
      <TeamDetailsModal
        team={teamDetails}
        isOpen={isModalOpen}
        isLoading={isLoadingDetails}
        onClose={handleCloseModal}
        onSelect={handleSelectFranchise}
      />
    </div>
  );
}
