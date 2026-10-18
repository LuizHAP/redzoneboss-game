'use client';

import {
  Loader2,
  Home,
  LogOut,
  Users,
  ChevronLeft,
  LayoutGrid,
  List,
  RefreshCw,
} from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState, useTransition } from 'react';

import { PlayerCard } from '@game/components/roster/playerCard';
import type { Player } from '@game/components/roster/playerCard';
import { PlayerDetailsModal } from '@game/components/roster/playerDetailsModal';
import {
  RosterFilters,
  defaultFilters,
  POSITION_GROUPS,
  type RosterFiltersState,
} from '@game/components/roster/rosterFilters';
import { Button } from '@game/components/ui/button/button';
import { Card, CardContent } from '@game/components/ui/card/card';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@game/components/ui/tabs/tabs';
import { useFranchise } from '@game/lib/franchise';
import { useTeamTextColor } from '@game/lib/teamColor/useTeamTextColor';
import { gamePaths } from '@game/navigation/gamePaths';
import { setPlayerStatus } from '@game/server/actions/roster/setPlayerStatus';

type PlayerStatus = 'all' | 'active' | 'inactive' | 'injured_reserve' | 'practice_squad';
type ViewMode = 'grid' | 'list';

interface RosterData {
  all: Player[];
  active: Player[];
  inactive: Player[];
  injuredReserve: Player[];
  practiceSquad: Player[];
}

interface RosterCounts {
  total: number;
  active: number;
  inactive: number;
  injuredReserve: number;
  practiceSquad: number;
  maxActive: number;
  maxPracticeSquad: number;
}

interface RosterScreenProps {
  roster: RosterData;
  rosterCounts: RosterCounts | null;
}

const ROSTER_STATUSES = ['active', 'inactive', 'injured_reserve', 'practice_squad'] as const;
type RosterStatus = (typeof ROSTER_STATUSES)[number];

function isRosterStatus(status: Player['status']): status is RosterStatus {
  return (ROSTER_STATUSES as readonly string[]).includes(status);
}

export function RosterScreen({ roster, rosterCounts }: RosterScreenProps) {
  const teamText = useTeamTextColor();
  const router = useRouter();
  const { selectedFranchise, isLoading: isFranchiseLoading, clearFranchise } = useFranchise();

  const [isRefreshing, startRefresh] = useTransition();

  // UI State
  const [selectedPlayer, setSelectedPlayer] = useState<Player | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [statusTab, setStatusTab] = useState<PlayerStatus>('all');
  const [viewMode, setViewMode] = useState<ViewMode>('grid');
  const [filters, setFilters] = useState<RosterFiltersState>(defaultFilters);

  // Handle player status update
  const handleUpdatePlayerStatus = async (playerId: string, newStatus: Player['status']) => {
    if (!isRosterStatus(newStatus)) {
      throw new Error(`A player cannot be moved to '${newStatus}' from the roster`);
    }
    const result = await setPlayerStatus({ playerId, status: newStatus });
    if (!result.ok) {
      throw new Error(result.message ?? 'Failed to update player status');
    }
  };

  // Handle player click
  const handlePlayerClick = (player: Player) => {
    setSelectedPlayer(player);
    setIsModalOpen(true);
  };

  // Handle modal close
  const handleModalClose = () => {
    setIsModalOpen(false);
    setSelectedPlayer(null);
  };

  const handleChangeFranchise = async () => {
    await clearFranchise();
    router.push(gamePaths.franchiseChange);
  };

  // Get players for current tab
  const getPlayersForTab = (): Player[] => {
    if (!roster) return [];

    switch (statusTab) {
      case 'active':
        return roster.active;
      case 'inactive':
        return roster.inactive;
      case 'injured_reserve':
        return roster.injuredReserve;
      case 'practice_squad':
        return roster.practiceSquad;
      default:
        return roster.all;
    }
  };

  // Filter and sort players
  const getFilteredPlayers = (): Player[] => {
    let players = getPlayersForTab();

    // Apply search filter
    if (filters.search) {
      const searchLower = filters.search.toLowerCase();
      players = players.filter(
        (p) =>
          p.firstName.toLowerCase().includes(searchLower) ||
          p.lastName.toLowerCase().includes(searchLower) ||
          `${p.firstName} ${p.lastName}`.toLowerCase().includes(searchLower) ||
          p.position.toLowerCase().includes(searchLower) ||
          p.number.toString().includes(searchLower)
      );
    }

    // Apply position group filter
    if (filters.positionGroup && filters.positionGroup !== 'All Positions') {
      const positions = POSITION_GROUPS[filters.positionGroup] as readonly string[];
      players = players.filter((p) => positions.includes(p.position));
    }

    // Apply specific position filter
    if (filters.position) {
      players = players.filter((p) => p.position === filters.position);
    }

    // Apply sorting
    players = [...players].sort((a, b) => {
      let comparison = 0;

      switch (filters.sortField) {
        case 'name':
          comparison = `${a.lastName} ${a.firstName}`.localeCompare(`${b.lastName} ${b.firstName}`);
          break;
        case 'position':
          comparison = a.position.localeCompare(b.position);
          break;
        case 'rating':
          comparison = b.overallRating - a.overallRating;
          break;
        case 'salary':
          comparison = b.salary - a.salary;
          break;
        case 'age':
          comparison = a.age - b.age;
          break;
        case 'experience':
          comparison = b.experience - a.experience;
          break;
      }

      return filters.sortDirection === 'asc' ? comparison : -comparison;
    });

    return players;
  };

  // Group players by position
  const groupPlayersByPosition = (players: Player[]): Record<string, Player[]> => {
    const grouped: Record<string, Player[]> = {};

    players.forEach((player) => {
      const pos = player.position;
      if (!grouped[pos]) {
        grouped[pos] = [];
      }
      grouped[pos]!.push(player);
    });

    return grouped;
  };

  const filteredPlayers = getFilteredPlayers();
  const groupedPlayers = groupPlayersByPosition(filteredPlayers);
  const totalPlayersForTab = getPlayersForTab().length;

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
    <div className="page" data-testid="roster-page">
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
            {/* Back Button */}
            <Link href={gamePaths.dashboard}>
              <Button variant="ghost" size="icon" className="shrink-0">
                <ChevronLeft className="h-5 w-5" />
              </Button>
            </Link>

            {/* Team Logo */}
            <div
              className="flex h-12 w-12 sm:h-14 sm:w-14 items-center justify-center rounded-xl text-lg sm:text-xl font-bold shadow-lg shrink-0"
              style={{
                backgroundColor: selectedFranchise.primaryColor,
                color: teamText(selectedFranchise.secondaryColor, selectedFranchise.primaryColor),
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

            {/* Page Title */}
            <div>
              <h1
                className="page-title flex items-center gap-2"
                style={{ color: teamText(selectedFranchise.primaryColor, undefined, 0.19) }}
              >
                <Users className="h-6 w-6" />
                Roster Management
              </h1>
              <p className="text-sm text-muted-foreground">
                {selectedFranchise.city} {selectedFranchise.name}
              </p>
            </div>
          </div>

          {/* Actions */}
          <div className="flex flex-wrap gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => startRefresh(() => router.refresh())}
              disabled={isRefreshing}
            >
              <RefreshCw className={`h-4 w-4 mr-1 ${isRefreshing ? 'animate-spin' : ''}`} />
              Refresh
            </Button>
            <Link href={gamePaths.entry}>
              <Button variant="ghost" size="sm">
                <Home className="h-4 w-4 mr-1" />
                Home
              </Button>
            </Link>
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                void handleChangeFranchise();
              }}
            >
              <LogOut className="h-4 w-4 mr-1" />
              Change Team
            </Button>
          </div>
        </div>
      </header>

      <main className="page-content">
        <div className="space-y-6">
          {/* Roster Overview Cards */}
          {rosterCounts && (
            <div
              className="grid grid-cols-2 sm:grid-cols-4 gap-4"
              data-tutorial-target="roster-overview"
            >
              <Card className="bg-green-500/10 border-green-500/30">
                <CardContent className="p-4 text-center">
                  <p className="text-2xl font-bold text-green-400">{rosterCounts.active}</p>
                  <p className="text-xs text-muted-foreground">
                    Active ({rosterCounts.maxActive} max)
                  </p>
                </CardContent>
              </Card>
              <Card className="bg-gray-500/10 border-gray-500/30">
                <CardContent className="p-4 text-center">
                  <p className="text-2xl font-bold text-gray-400">{rosterCounts.inactive}</p>
                  <p className="text-xs text-muted-foreground">Inactive</p>
                </CardContent>
              </Card>
              <Card className="bg-red-500/10 border-red-500/30">
                <CardContent className="p-4 text-center">
                  <p className="text-2xl font-bold text-red-400">{rosterCounts.injuredReserve}</p>
                  <p className="text-xs text-muted-foreground">Injured Reserve</p>
                </CardContent>
              </Card>
              <Card className="bg-blue-500/10 border-blue-500/30">
                <CardContent className="p-4 text-center">
                  <p className="text-2xl font-bold text-blue-400">{rosterCounts.practiceSquad}</p>
                  <p className="text-xs text-muted-foreground">
                    Practice Squad ({rosterCounts.maxPracticeSquad} max)
                  </p>
                </CardContent>
              </Card>
            </div>
          )}

          {/* Status Tabs */}
          <Tabs value={statusTab} onValueChange={(v) => setStatusTab(v as PlayerStatus)}>
            <div className="flex flex-col sm:flex-row gap-4 sm:items-center justify-between">
              <TabsList data-testid="roster-status-tabs">
                <TabsTrigger value="all">All ({rosterCounts?.total || 0})</TabsTrigger>
                <TabsTrigger value="active">Active ({rosterCounts?.active || 0})</TabsTrigger>
                <TabsTrigger value="inactive">Inactive ({rosterCounts?.inactive || 0})</TabsTrigger>
                <TabsTrigger value="injured_reserve">
                  IR ({rosterCounts?.injuredReserve || 0})
                </TabsTrigger>
                <TabsTrigger value="practice_squad">
                  PS ({rosterCounts?.practiceSquad || 0})
                </TabsTrigger>
              </TabsList>

              {/* View Mode Toggle */}
              <div className="flex items-center gap-2">
                <span className="text-sm text-muted-foreground">View:</span>
                <div className="flex rounded-md border">
                  <Button
                    variant={viewMode === 'grid' ? 'default' : 'ghost'}
                    size="sm"
                    className="rounded-r-none"
                    onClick={() => setViewMode('grid')}
                  >
                    <LayoutGrid className="h-4 w-4" />
                  </Button>
                  <Button
                    variant={viewMode === 'list' ? 'default' : 'ghost'}
                    size="sm"
                    className="rounded-l-none"
                    onClick={() => setViewMode('list')}
                  >
                    <List className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            </div>

            {/* Filters */}
            <div className="mt-4" data-tutorial-target="roster-filters">
              <RosterFilters
                filters={filters}
                onFiltersChange={setFilters}
                teamPrimaryColor={selectedFranchise.primaryColor}
                playerCount={filteredPlayers.length}
                totalCount={totalPlayersForTab}
              />
            </div>

            {/* Player Content */}
            <TabsContent value={statusTab} className="mt-6">
              {filteredPlayers.length === 0 ? (
                <Card>
                  <CardContent className="p-8 text-center">
                    <Users className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
                    <p className="text-lg font-medium">No players found</p>
                    <p className="text-sm text-muted-foreground">
                      {filters.search || filters.position || filters.positionGroup
                        ? 'Try adjusting your filters'
                        : 'No players in this category'}
                    </p>
                  </CardContent>
                </Card>
              ) : viewMode === 'grid' ? (
                // Grid View - Grouped by Position
                <div className="space-y-8">
                  {Object.entries(groupedPlayers)
                    .sort(([a], [b]) => a.localeCompare(b))
                    .map(([position, players]) => (
                      <div key={position} data-tutorial-target="position-group">
                        <div className="flex items-center gap-2 mb-4">
                          <div
                            className="w-2 h-6 rounded-full"
                            style={{ backgroundColor: selectedFranchise.primaryColor }}
                          />
                          <h2 className="text-lg font-semibold">{position}</h2>
                          <span className="text-sm text-muted-foreground">({players.length})</span>
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
                          {players.map((player) => (
                            <div key={player.id} data-tutorial-target="player-card">
                              <PlayerCard
                                player={player}
                                teamPrimaryColor={selectedFranchise.primaryColor}
                                teamSecondaryColor={selectedFranchise.secondaryColor}
                                onClick={handlePlayerClick}
                              />
                            </div>
                          ))}
                        </div>
                      </div>
                    ))}
                </div>
              ) : (
                // List View
                <Card>
                  <CardContent className="p-4 space-y-2">
                    {filteredPlayers.map((player) => (
                      <div key={player.id} data-tutorial-target="player-card">
                        <PlayerCard
                          player={player}
                          teamPrimaryColor={selectedFranchise.primaryColor}
                          teamSecondaryColor={selectedFranchise.secondaryColor}
                          onClick={handlePlayerClick}
                          compact
                        />
                      </div>
                    ))}
                  </CardContent>
                </Card>
              )}
            </TabsContent>
          </Tabs>
        </div>
      </main>

      {/* Player Details Modal */}
      <div data-tutorial-target="player-details-modal">
        <PlayerDetailsModal
          player={selectedPlayer}
          isOpen={isModalOpen}
          onClose={handleModalClose}
          onUpdateStatus={handleUpdatePlayerStatus}
          teamPrimaryColor={selectedFranchise.primaryColor}
          teamSecondaryColor={selectedFranchise.secondaryColor}
        />
      </div>
    </div>
  );
}
