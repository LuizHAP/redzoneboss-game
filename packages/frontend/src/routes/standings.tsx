import { API_BASE_URL } from '@endzone/shared/constants/app';
import { createFileRoute, useNavigate } from '@tanstack/react-router';
import { Loader2, Trophy, BarChart3, Users, Calendar, GitCompare } from 'lucide-react';
import { useQueryState, parseAsString } from 'nuqs';
import { useState, useEffect } from 'react';

import { DivisionStandings } from '@/components/standings/divisionStandings';
import { GameRecords } from '@/components/standings/gameRecords';
import { LeagueRankings } from '@/components/standings/leagueRankings';
import { PlayerPerformance } from '@/components/standings/playerPerformance';
import { TeamComparison } from '@/components/standings/teamComparison';
import { TeamStatistics } from '@/components/standings/teamStatistics';
import { Button } from '@/components/ui/button/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs/tabs';

// In the link, so a reload keeps it: no week in the link means the current one
const ALL_WEEKS = 'all';
export const Route = createFileRoute('/standings')({
  component: StandingsPage,
});

interface TeamStanding {
  teamId: string;
  teamName: string;
  teamCity: string;
  abbreviation: string;
  conference: string;
  division: string;
  primaryColor: string;
  secondaryColor: string;
  logoUrl: string | null;
  wins: number | null;
  losses: number | null;
  ties: number | null;
  pointsFor: number | null;
  pointsAgainst: number | null;
  divisionRank: number | null;
  conferenceRank: number | null;
}

interface RankedTeam extends TeamStanding {
  rank: number;
  winPercentage: string;
  pointDifferential: number;
}

interface PlayerStats {
  playerId: string;
  firstName: string;
  lastName: string;
  position: string;
  number: number;
  teamId: string | null;
  overallRating: number;
  age: number;
  experience: number;
  teamName: string | null;
  teamCity: string | null;
  teamAbbreviation: string | null;
  teamPrimaryColor: string | null;
  gamesPlayed: number | null;
  passingYards: number | null;
  passingTouchdowns: number | null;
  interceptions: number | null;
  completions: number | null;
  attempts: number | null;
  rushingYards: number | null;
  rushingTouchdowns: number | null;
  carries: number | null;
  receivingYards: number | null;
  receivingTouchdowns: number | null;
  receptions: number | null;
  targets: number | null;
  tackles: number | null;
  sacks: number | null;
  forcedFumbles: number | null;
  defensiveInterceptions: number | null;
  fieldGoalsMade: number | null;
  fieldGoalsAttempted: number | null;
}

interface TeamInfo {
  id: string;
  name: string;
  city: string;
  abbreviation: string;
  conference: string;
  division: string;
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

interface StandingsByDivision {
  [division: string]: TeamStanding[];
}

interface StandingsByConference {
  [conference: string]: StandingsByDivision;
}

interface SeasonStats {
  wins: number;
  losses: number;
  ties: number;
  pointsFor: number;
  pointsAgainst: number;
  divisionRank: number | null;
  conferenceRank: number | null;
}

interface AggregateStats {
  totalYards: number;
  passingYards: number;
  rushingYards: number;
  fieldGoalsMade: number;
  fieldGoalsAttempted: number;
  turnovers: number;
  firstDowns: number;
  thirdDownConversions: number;
  thirdDownAttempts: number;
  penalties: number;
  penaltyYards: number;
  gamesPlayed: number;
}

interface TeamStats {
  wins: number;
  losses: number;
  ties: number;
  pointsFor: number;
  pointsAgainst: number;
  divisionRank: number | null;
  conferenceRank: number | null;
}

interface HeadToHeadGame {
  id: string;
  homeTeamId: string;
  awayTeamId: string;
  homeScore: number;
  awayScore: number;
  scheduledDate: string;
  status: string;
}

function StandingsPage() {
  const [activeTab, setActiveTab] = useQueryState('tab', { defaultValue: 'standings' });
  const [isLoading, setIsLoading] = useState(true);
  const navigate = useNavigate();

  // Standings data
  const [standings, setStandings] = useState<Record<string, Record<string, TeamStanding[]>>>({});
  const [rankings, setRankings] = useState<RankedTeam[]>([]);
  const [conferenceFilterString, setConferenceFilterString] = useQueryState(
    'conference',
    parseAsString.withDefault('')
  );
  const conferenceFilter =
    conferenceFilterString === 'AFC' || conferenceFilterString === 'NFC'
      ? conferenceFilterString
      : null;
  const setConferenceFilter = (conference: 'AFC' | 'NFC' | null) =>
    setConferenceFilterString(conference || '');

  // Player stats
  const [players, setPlayers] = useState<PlayerStats[]>([]);
  const [isLoadingPlayers, setIsLoadingPlayers] = useState(false);

  // Game records
  const [games, setGames] = useState<Game[]>([]);
  const [isLoadingGames, setIsLoadingGames] = useState(false);
  const [gameStatusFilter, setGameStatusFilter] = useQueryState('status', {
    defaultValue: 'completed',
  });
  const [gameWeekFilterString, setGameWeekFilterString] = useQueryState(
    'week',
    parseAsString.withDefault('')
  );
  const gameWeekFilter =
    gameWeekFilterString && gameWeekFilterString !== ALL_WEEKS
      ? Number.parseInt(gameWeekFilterString, 10)
      : null;
  const setGameWeekFilter = (week: number | null) =>
    setGameWeekFilterString(week === null ? ALL_WEEKS : week.toString());
  const [gamePagination, setGamePagination] = useState({ limit: 10, offset: 0 });
  const [, setCurrentWeek] = useState<number | null>(null);

  // Team comparison
  const [selectedTeam1, setSelectedTeam1] = useState<string | null>(null);
  const [selectedTeam2, setSelectedTeam2] = useState<string | null>(null);
  const [comparisonData, setComparisonData] = useState<{
    team1: (TeamInfo & { stats: TeamStats | null }) | null;
    team2: (TeamInfo & { stats: TeamStats | null }) | null;
    headToHead: {
      team1Wins: number;
      team2Wins: number;
      ties: number;
      games: HeadToHeadGame[];
    } | null;
  } | null>(null);
  const [isLoadingComparison, setIsLoadingComparison] = useState(false);

  // Selected team for detailed stats
  const [selectedTeamId, setSelectedTeamId] = useQueryState('teamId', { defaultValue: '' });
  const [teamDetails, setTeamDetails] = useState<{
    team: TeamInfo | null;
    seasonStats: SeasonStats[] | null;
    aggregateStats: AggregateStats | null;
  } | null>(null);
  const [teamGames, setTeamGames] = useState<
    Array<{
      id: string;
      week: number;
      status: string;
      isHomeGame: boolean;
      opponentName: string;
      opponentAbbr: string;
      teamScore: number;
      opponentScore: number;
      playCount: number;
    }>
  >([]);
  const [isLoadingTeamDetails, setIsLoadingTeamDetails] = useState(false);

  // All teams list for comparison selector
  const [allTeams, setAllTeams] = useState<TeamInfo[]>([]);

  // Fetch initial standings and rankings
  useEffect(() => {
    const fetchData = async () => {
      setIsLoading(true);
      try {
        const [standingsRes, rankingsRes, seasonRes] = await Promise.all([
          fetch(`${API_BASE_URL}/standings`),
          fetch(`${API_BASE_URL}/standings/rankings`),
          fetch(`${API_BASE_URL}/seasons/current`),
        ]);

        if (standingsRes.ok) {
          const data = await standingsRes.json();
          if (data.success) {
            setStandings(data.data.standings);

            // Extract all teams for comparison selector
            const teams: TeamInfo[] = [];
            Object.values(data.data.standings as StandingsByConference).forEach(
              (conference: StandingsByDivision) => {
                Object.values(conference).forEach((division: TeamStanding[]) => {
                  division.forEach((team: TeamStanding) => {
                    teams.push({
                      id: team.teamId,
                      name: team.teamName,
                      city: team.teamCity,
                      abbreviation: team.abbreviation,
                      conference: team.conference,
                      division: team.division,
                      primaryColor: team.primaryColor,
                      secondaryColor: team.secondaryColor,
                      logoUrl: team.logoUrl,
                    });
                  });
                });
              }
            );
            setAllTeams(teams);
          }
        }

        if (rankingsRes.ok) {
          const data = await rankingsRes.json();
          if (data.success) {
            setRankings(data.data.rankings);
          }
        }

        if (seasonRes.ok) {
          const data = await seasonRes.json();
          if (data.success && data.data.currentWeek) {
            setCurrentWeek(data.data.currentWeek);
            void setGameWeekFilterString((week) => week || String(data.data.currentWeek));
          }
        }
      } catch (error) {
        console.error('Error fetching standings data:', error);
      } finally {
        setIsLoading(false);
      }
    };

    fetchData().catch((err) => console.error('Error fetching standings:', err));
  }, []);

  // Sync activeTab to team-stats when teamId is set
  useEffect(() => {
    if (selectedTeamId && selectedTeamId !== '' && activeTab !== 'team-stats') {
      void setActiveTab('team-stats');
    }
  }, [selectedTeamId, activeTab]);

  // Fetch player stats when tab changes
  useEffect(() => {
    if (activeTab === 'players' && players.length === 0) {
      const fetchPlayers = async () => {
        setIsLoadingPlayers(true);
        try {
          const res = await fetch(`${API_BASE_URL}/standings/players/stats?limit=50`);
          if (res.ok) {
            const data = await res.json();
            if (data.success) {
              setPlayers(data.data.players);
            }
          }
        } catch (error) {
          console.error('Error fetching player stats:', error);
        } finally {
          setIsLoadingPlayers(false);
        }
      };
      fetchPlayers().catch((err) => console.error('Error fetching players:', err));
    }
  }, [activeTab, players.length]);

  // Fetch games when tab changes or filters change
  useEffect(() => {
    if (activeTab === 'games') {
      const fetchGames = async () => {
        setIsLoadingGames(true);
        try {
          const params = new URLSearchParams();
          params.append('limit', gamePagination.limit.toString());
          params.append('offset', gamePagination.offset.toString());
          if (gameStatusFilter !== 'all') {
            params.append('status', gameStatusFilter);
          }
          if (gameWeekFilter !== null) {
            params.append('week', gameWeekFilter.toString());
          }

          const res = await fetch(`${API_BASE_URL}/standings/games?${params.toString()}`);
          if (res.ok) {
            const data = await res.json();
            if (data.success) {
              setGames(data.data.games);
            }
          }
        } catch (error) {
          console.error('Error fetching games:', error);
        } finally {
          setIsLoadingGames(false);
        }
      };
      fetchGames().catch((err) => console.error('Error fetching games:', err));
    }
  }, [activeTab, gameStatusFilter, gameWeekFilter, gamePagination]);

  // Fetch team details when a team is selected
  useEffect(() => {
    if (selectedTeamId && selectedTeamId !== '') {
      const fetchTeamDetails = async () => {
        setIsLoadingTeamDetails(true);
        try {
          const [statsRes, gamesRes] = await Promise.all([
            fetch(`${API_BASE_URL}/standings/team/${selectedTeamId}/stats`),
            fetch(`${API_BASE_URL}/standings/team/${selectedTeamId}/games`),
          ]);

          if (statsRes.ok) {
            const statsData = await statsRes.json();
            if (statsData.success) {
              setTeamDetails(statsData.data);
            }
          }

          if (gamesRes.ok) {
            const gamesData = await gamesRes.json();
            if (gamesData.success) {
              setTeamGames(gamesData.data);
            }
          }
        } catch (error) {
          console.error('Error fetching team details:', error);
        } finally {
          setIsLoadingTeamDetails(false);
        }
      };
      fetchTeamDetails().catch((err) => console.error('Error fetching team details:', err));
    }
  }, [selectedTeamId]);

  // Fetch comparison data when two teams are selected
  useEffect(() => {
    if (selectedTeam1 && selectedTeam2 && activeTab === 'compare') {
      const fetchComparison = async () => {
        setIsLoadingComparison(true);
        try {
          const res = await fetch(
            `${API_BASE_URL}/standings/compare/${selectedTeam1}/${selectedTeam2}`
          );
          if (res.ok) {
            const data = await res.json();
            if (data.success) {
              setComparisonData(data.data);
            }
          }
        } catch (error) {
          console.error('Error fetching comparison:', error);
        } finally {
          setIsLoadingComparison(false);
        }
      };
      fetchComparison().catch((err) => console.error('Error fetching comparison:', err));
    }
  }, [selectedTeam1, selectedTeam2, activeTab]);

  const handleTeamClick = (teamId: string) => {
    void setSelectedTeamId(teamId);
    void setActiveTab('team-stats');
    window.scrollTo({ top: 0 });
  };

  const handleGamePageChange = (offset: number) => {
    setGamePagination((prev) => ({ ...prev, offset }));
  };

  if (isLoading) {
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
    <div className="page" data-testid="standings-page">
      {/* Header */}
      <header className="page-header">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="page-title flex items-center gap-2">
              <Trophy className="h-6 w-6" />
              Standings & Analytics
            </h1>
            <p className="text-muted-foreground text-sm mt-1">
              View league standings, player stats, and game records
            </p>
          </div>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => {
              void navigate({ to: '/dashboard' });
            }}
          >
            Dashboard
          </Button>
        </div>
      </header>

      <main className="page-content">
        <Tabs
          value={activeTab}
          onValueChange={(value) => {
            void setActiveTab(value);
          }}
        >
          <TabsList className="grid w-full grid-cols-2 sm:grid-cols-5 mb-6">
            <TabsTrigger value="standings" className="flex items-center gap-1">
              <Trophy className="h-4 w-4" />
              <span className="hidden sm:inline">Standings</span>
            </TabsTrigger>
            <TabsTrigger value="rankings" className="flex items-center gap-1">
              <BarChart3 className="h-4 w-4" />
              <span className="hidden sm:inline">Rankings</span>
            </TabsTrigger>
            <TabsTrigger value="players" className="flex items-center gap-1">
              <Users className="h-4 w-4" />
              <span className="hidden sm:inline">Players</span>
            </TabsTrigger>
            <TabsTrigger value="games" className="flex items-center gap-1">
              <Calendar className="h-4 w-4" />
              <span className="hidden sm:inline">Games</span>
            </TabsTrigger>
            <TabsTrigger value="compare" className="flex items-center gap-1">
              <GitCompare className="h-4 w-4" />
              <span className="hidden sm:inline">Compare</span>
            </TabsTrigger>
          </TabsList>

          {/* Division Standings Tab */}
          <TabsContent value="standings">
            <DivisionStandings standings={standings} onTeamClick={handleTeamClick} />
          </TabsContent>

          {/* League Rankings Tab */}
          <TabsContent value="rankings">
            <LeagueRankings
              rankings={rankings}
              conferenceFilter={conferenceFilter}
              onConferenceFilterChange={(conference) => {
                void setConferenceFilter(conference);
              }}
              onTeamClick={handleTeamClick}
            />
          </TabsContent>

          {/* Player Performance Tab */}
          <TabsContent value="players">
            <PlayerPerformance players={players} isLoading={isLoadingPlayers} />
          </TabsContent>

          {/* Game Records Tab */}
          <TabsContent value="games">
            <GameRecords
              games={games}
              isLoading={isLoadingGames}
              statusFilter={gameStatusFilter}
              weekFilter={gameWeekFilter}
              onStatusFilter={(status) => {
                void setGameStatusFilter(status);
              }}
              onWeekFilter={(week) => {
                void setGameWeekFilter(week);
              }}
              pagination={gamePagination}
              onPageChange={handleGamePageChange}
            />
          </TabsContent>

          {/* Team Comparison Tab */}
          <TabsContent value="compare">
            <div className="space-y-4">
              {/* Team Selection */}
              <div className="flex flex-col sm:flex-row gap-4 items-center justify-center">
                <select
                  className="w-full sm:w-64 p-2 rounded-md border bg-background"
                  value={selectedTeam1 || ''}
                  onChange={(e) => setSelectedTeam1(e.target.value || null)}
                >
                  <option value="">Select Team 1</option>
                  {allTeams.map((team) => (
                    <option key={team.id} value={team.id}>
                      {team.city} {team.name}
                    </option>
                  ))}
                </select>
                <span className="text-muted-foreground font-medium">VS</span>
                <select
                  className="w-full sm:w-64 p-2 rounded-md border bg-background"
                  value={selectedTeam2 || ''}
                  onChange={(e) => setSelectedTeam2(e.target.value || null)}
                >
                  <option value="">Select Team 2</option>
                  {allTeams
                    .filter((t) => t.id !== selectedTeam1)
                    .map((team) => (
                      <option key={team.id} value={team.id}>
                        {team.city} {team.name}
                      </option>
                    ))}
                </select>
              </div>

              <TeamComparison
                team1={comparisonData?.team1 || null}
                team2={comparisonData?.team2 || null}
                headToHead={comparisonData?.headToHead || null}
                isLoading={isLoadingComparison}
              />
            </div>
          </TabsContent>

          {/* Team Statistics Detail View */}
          <TabsContent value="team-stats">
            <div className="space-y-4">
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  void setActiveTab('standings');
                  void setSelectedTeamId('');
                }}
              >
                ← Back to Standings
              </Button>
              <TeamStatistics
                team={teamDetails?.team || null}
                seasonStats={teamDetails?.seasonStats || null}
                aggregateStats={teamDetails?.aggregateStats || null}
                games={teamGames}
                isLoading={isLoadingTeamDetails}
              />
            </div>
          </TabsContent>
        </Tabs>
      </main>
    </div>
  );
}
