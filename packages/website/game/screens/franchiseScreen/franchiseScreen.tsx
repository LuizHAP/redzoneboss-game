'use client';

import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { useState, useMemo, useTransition } from 'react';

import {
  FranchiseFilters,
  type Conference,
  type Division,
} from '@game/components/franchise/franchiseFilters';
import { TeamCard } from '@game/components/franchise/teamCard';
import { TeamDetailsModal, type TeamDetails } from '@game/components/franchise/teamDetailsModal';
import { Button } from '@game/components/ui/button/button';
import { useFranchise } from '@game/lib/franchise';
import { useTeamTextColor } from '@game/lib/teamColor/useTeamTextColor';
import { gamePaths } from '@game/navigation/gamePaths';
import type { Franchise } from '@game/server/data/league/types';

// The page header's bg-black/20 over each theme's page
const PAGE_HEADER = { light: '#cccccc', dark: '#0a0a0a' };

interface FranchiseScreenProps {
  franchises: Franchise[];
  /** The team the address opens in the details modal (`?team=`), read on the server */
  teamDetails: TeamDetails | null;
  isChangingFranchise: boolean;
}

export function FranchiseScreen({
  franchises: teams,
  teamDetails,
  isChangingFranchise,
}: FranchiseScreenProps) {
  const teamText = useTeamTextColor();
  const router = useRouter();
  const searchParams = useSearchParams();
  const { selectFranchise, selectedFranchise } = useFranchise();
  const [isLoadingDetails, startLoadingDetails] = useTransition();

  // Filter state
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedConference, setSelectedConference] = useState<Conference>('all');
  const [selectedDivision, setSelectedDivision] = useState<Division>('all');

  // The modal opens at once; its team arrives when the page is read again with `?team=`.
  const [selectedTeamId, setSelectedTeamId] = useState<string | null>(teamDetails?.id ?? null);
  const isModalOpen = selectedTeamId !== null;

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
    const grouped: Record<string, Record<string, Franchise[]>> = {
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

  const showTeam = (teamId: string | null) => {
    const params = new URLSearchParams(searchParams);
    if (teamId === null) params.delete('team');
    else params.set('team', teamId);
    const query = params.toString();
    startLoadingDetails(() =>
      router.replace(query === '' ? gamePaths.franchise : `${gamePaths.franchise}?${query}`, {
        scroll: false,
      })
    );
  };

  const handleTeamClick = (teamId: string) => {
    setSelectedTeamId(teamId);
    showTeam(teamId);
  };

  // Handle franchise selection
  const handleSelectFranchise = async (teamId: string) => {
    const team = teams.find((t) => t.id === teamId);
    if (team) {
      console.log('[Franchise] Selecting franchise:', team.city, team.name);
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
        setSelectedTeamId(null);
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
    setSelectedTeamId(null);
    showTeam(null);
  };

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
                                onClick={() => handleTeamClick(team.id)}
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
                  onClick={() => handleTeamClick(team.id)}
                />
              </div>
            ))}
          </div>
        )}
      </main>

      {/* Team Details Modal */}
      <div data-tutorial-target="team-details-modal">
        <TeamDetailsModal
          team={teamDetails?.id === selectedTeamId ? teamDetails : null}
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
