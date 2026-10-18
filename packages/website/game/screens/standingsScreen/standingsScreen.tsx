'use client';

import { Loader2, Trophy, BarChart3, Users, Calendar, GitCompare } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useQueryState, useQueryStates, parseAsString } from 'nuqs';
import { useTransition } from 'react';

import { DivisionStandings } from '@game/components/standings/divisionStandings';
import { GameRecords } from '@game/components/standings/gameRecords';
import { LeagueRankings } from '@game/components/standings/leagueRankings';
import { PlayerPerformance } from '@game/components/standings/playerPerformance';
import { TeamComparison } from '@game/components/standings/teamComparison';
import { TeamStatistics } from '@game/components/standings/teamStatistics';
import { Button } from '@game/components/ui/button/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@game/components/ui/tabs/tabs';
import { gamePaths } from '@game/navigation/gamePaths';
import {
  ALL_WEEKS,
  GAME_STATUS_FILTERS,
  GAMES_PER_PAGE,
  STANDINGS_TABS,
  standingsSearchParams,
} from '@game/navigation/standingsSearchParams';
import type { StandingsTabData } from '@game/server/data/standings/types';

function isOneOf<T extends string>(values: readonly T[], value: string): value is T {
  return (values as readonly string[]).includes(value);
}

function TabLoading() {
  return (
    <div className="loading">
      <Loader2 className="h-10 w-10 animate-spin text-primary" />
    </div>
  );
}

export function StandingsScreen({
  standings,
  rankings,
  leaders,
  gameRecords,
  comparison,
  team,
}: StandingsTabData) {
  const router = useRouter();
  const [isReading, startReading] = useTransition();
  const [search, setSearch] = useQueryStates(standingsSearchParams, {
    shallow: false,
    startTransition: startReading,
  });
  const activeTab = search.teamId !== '' ? 'team-stats' : search.tab;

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

  const gameWeekFilter =
    search.week === ALL_WEEKS
      ? null
      : search.week === ''
        ? (gameRecords?.week ?? null)
        : Number.parseInt(search.week, 10);

  const handleTeamClick = (teamId: string) => {
    void setSearch({ teamId, tab: 'team-stats' });
    window.scrollTo({ top: 0 });
  };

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
              router.push(gamePaths.dashboard);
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
            if (isOneOf(STANDINGS_TABS, value)) {
              void setSearch({ tab: value });
            }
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
            {standings === undefined ? (
              <TabLoading />
            ) : (
              <DivisionStandings standings={standings ?? {}} onTeamClick={handleTeamClick} />
            )}
          </TabsContent>

          {/* League Rankings Tab */}
          <TabsContent value="rankings">
            {rankings === undefined ? (
              <TabLoading />
            ) : (
              <LeagueRankings
                rankings={rankings}
                conferenceFilter={conferenceFilter}
                onConferenceFilterChange={(conference) => {
                  void setConferenceFilter(conference);
                }}
                onTeamClick={handleTeamClick}
              />
            )}
          </TabsContent>

          {/* Player Performance Tab */}
          <TabsContent value="players">
            {leaders === undefined ? <TabLoading /> : <PlayerPerformance leaders={leaders} />}
          </TabsContent>

          {/* Game Records Tab */}
          <TabsContent value="games">
            {gameRecords === undefined ? (
              <TabLoading />
            ) : (
              <GameRecords
                games={gameRecords.games}
                isLoading={isReading}
                statusFilter={search.status}
                weekFilter={gameWeekFilter}
                onStatusFilter={(status) => {
                  if (isOneOf(GAME_STATUS_FILTERS, status)) {
                    void setSearch({ status });
                  }
                }}
                onWeekFilter={(week) => {
                  void setSearch({ week: week === null ? ALL_WEEKS : week.toString() });
                }}
                pagination={{ limit: GAMES_PER_PAGE, offset: search.offset }}
                onPageChange={(offset) => {
                  void setSearch({ offset });
                }}
              />
            )}
          </TabsContent>

          {/* Team Comparison Tab */}
          <TabsContent value="compare">
            <div className="space-y-4">
              {/* Team Selection */}
              <div className="flex flex-col sm:flex-row gap-4 items-center justify-center">
                <select
                  className="w-full sm:w-64 p-2 rounded-md border bg-background"
                  value={search.team1}
                  onChange={(e) => {
                    void setSearch({ team1: e.target.value });
                  }}
                >
                  <option value="">Select Team 1</option>
                  {(comparison?.teams ?? []).map((team) => (
                    <option key={team.id} value={team.id}>
                      {team.city} {team.name}
                    </option>
                  ))}
                </select>
                <span className="text-muted-foreground font-medium">VS</span>
                <select
                  className="w-full sm:w-64 p-2 rounded-md border bg-background"
                  value={search.team2}
                  onChange={(e) => {
                    void setSearch({ team2: e.target.value });
                  }}
                >
                  <option value="">Select Team 2</option>
                  {(comparison?.teams ?? [])
                    .filter((t) => t.id !== search.team1)
                    .map((team) => (
                      <option key={team.id} value={team.id}>
                        {team.city} {team.name}
                      </option>
                    ))}
                </select>
              </div>

              <TeamComparison
                team1={comparison?.result?.team1 ?? null}
                team2={comparison?.result?.team2 ?? null}
                headToHead={comparison?.result?.headToHead ?? null}
                isLoading={isReading}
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
                  void setSearch({ tab: 'standings', teamId: '', game: '' });
                }}
              >
                ← Back to Standings
              </Button>
              <TeamStatistics
                team={team?.details?.team ?? null}
                seasonStats={team?.details?.seasonStats ?? null}
                aggregateStats={team?.details?.aggregateStats ?? null}
                games={team?.games ?? []}
                isLoading={team === undefined}
                plays={team?.plays ?? null}
                selectedGameId={search.game === '' ? null : search.game}
                isLoadingPlays={isReading}
                onGameSelect={(game) => {
                  void setSearch({ game: game ?? '' });
                }}
              />
            </div>
          </TabsContent>
        </Tabs>
      </main>
    </div>
  );
}
