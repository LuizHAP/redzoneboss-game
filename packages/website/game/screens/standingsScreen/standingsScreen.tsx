'use client';

import { Loader2 } from 'lucide-react';
import { useQueryState, useQueryStates, parseAsString } from 'nuqs';
import { useTransition } from 'react';

import { DivisionStandings } from '@game/components/standings/divisionStandings/divisionStandings';
import { GameRecords } from '@game/components/standings/gameRecords/gameRecords';
import { LeagueRankings } from '@game/components/standings/leagueRankings/leagueRankings';
import { PlayerPerformance } from '@game/components/standings/playerPerformance/playerPerformance';
import { StandingsTabsList } from '@game/components/standings/standingsTabsList/standingsTabsList';
import { TeamPicker } from '@game/components/standings/teamComparison/components/teamPicker/teamPicker';
import { TeamComparison } from '@game/components/standings/teamComparison/teamComparison';
import { TeamView } from '@game/components/standings/teamView/teamView';
import { Tabs, TabsContent } from '@game/components/ui/tabs/tabs';
import { useFranchise } from '@game/lib/franchise';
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
  const teamId = useFranchise().selectedFranchise?.id;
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
      <main className="page-content mx-auto flex w-full max-w-7xl flex-col gap-4">
        <Tabs
          value={activeTab}
          onValueChange={(value) => {
            if (isOneOf(STANDINGS_TABS, value)) {
              void setSearch({ tab: value });
            }
          }}
        >
          <StandingsTabsList />

          <TabsContent value="standings" className="mt-4">
            {standings === undefined ? (
              <TabLoading />
            ) : (
              <DivisionStandings
                standings={standings ?? {}}
                onTeamClick={handleTeamClick}
                teamId={teamId}
              />
            )}
          </TabsContent>

          <TabsContent value="rankings" className="mt-4">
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
                teamId={teamId}
              />
            )}
          </TabsContent>

          <TabsContent value="players" className="mt-4">
            {leaders === undefined ? <TabLoading /> : <PlayerPerformance leaders={leaders} />}
          </TabsContent>

          <TabsContent value="games" className="mt-4">
            {gameRecords === undefined ? (
              <TabLoading />
            ) : (
              <GameRecords
                games={gameRecords.games}
                isLoading={isReading}
                statusFilter={search.status}
                weekFilter={gameWeekFilter}
                totalWeeks={gameRecords.totalWeeks}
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

          <TabsContent value="compare" className="mt-4">
            <TeamComparison
              team1={comparison?.result?.team1 ?? null}
              team2={comparison?.result?.team2 ?? null}
              headToHead={comparison?.result?.headToHead ?? null}
              isLoading={isReading}
              picker={
                <TeamPicker
                  teams={comparison?.teams ?? []}
                  team1Id={search.team1}
                  team2Id={search.team2}
                  headToHead={comparison?.result?.headToHead ?? null}
                  onTeam1Change={(team1) => {
                    void setSearch({ team1 });
                  }}
                  onTeam2Change={(team2) => {
                    void setSearch({ team2 });
                  }}
                />
              }
            />
          </TabsContent>

          <TabsContent value="team-stats" className="mt-4">
            <TeamView
              team={team}
              selectedGameId={search.game === '' ? null : search.game}
              isReading={isReading}
              onBack={() => {
                void setSearch({ tab: 'standings', teamId: '', game: '' });
              }}
              onGameSelect={(game) => {
                void setSearch({ game: game ?? '' });
              }}
            />
          </TabsContent>
        </Tabs>
      </main>
    </div>
  );
}
