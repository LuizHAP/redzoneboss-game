'use client';

import { LayoutGrid, List, Loader2, Users } from 'lucide-react';
import { useState } from 'react';

import type { RosterScreenProps } from './types';

import { HqBlock } from '@game/components/hq/hqBlock/hqBlock';
import { PayrollBar } from '@game/components/hq/rosterPulse/components/payrollBar/payrollBar';
import { PlayerDetailsModal } from '@game/components/roster/playerDetailsModal/playerDetailsModal';
import { PlayerGrid } from '@game/components/roster/playerGrid/playerGrid';
import { PlayerTable } from '@game/components/roster/playerTable/playerTable';
import { ReleaseDialog } from '@game/components/roster/releaseDialog/releaseDialog';
import { RosterFilters } from '@game/components/roster/rosterFilters/rosterFilters';
import { RosterHighlights } from '@game/components/roster/rosterHighlights/rosterHighlights';
import { RosterSummary } from '@game/components/roster/rosterSummary/rosterSummary';
import { Tabs } from '@game/components/ui/tabs/tabs';
import {
  UnderlineTabsList,
  UnderlineTabsTrigger,
} from '@game/components/ui/underlineTabs/underlineTabs';
import { useFranchise } from '@game/lib/franchise';
import { defaultFilters, type RosterFiltersState } from '@game/lib/roster/rosterFilterOptions';
import { filterRoster, groupByPosition, playersForTab } from '@game/lib/roster/rosterView';
import type { Player, RosterTab } from '@game/lib/roster/types';
import { cn } from '@game/lib/utils';
import { setPlayerStatus } from '@game/server/actions/roster/setPlayerStatus';

const ROSTER_STATUSES = ['active', 'inactive', 'injured_reserve', 'practice_squad'] as const;
type RosterStatus = (typeof ROSTER_STATUSES)[number];

function isRosterStatus(status: Player['status']): status is RosterStatus {
  return (ROSTER_STATUSES as readonly string[]).includes(status);
}

async function updatePlayerStatus(playerId: string, newStatus: Player['status']) {
  if (!isRosterStatus(newStatus)) {
    throw new Error(`A player cannot be moved to '${newStatus}' from the roster`);
  }
  const result = await setPlayerStatus({ playerId, status: newStatus });
  if (!result.ok) {
    throw new Error(result.message ?? 'Failed to update player status');
  }
}

const VIEW_BUTTON =
  'inline-flex h-8 items-center gap-1.5 rounded-md px-3 text-[13px] font-semibold';

export function RosterScreen({ roster, rosterCounts, hubRoster, injuries }: RosterScreenProps) {
  const { selectedFranchise, isLoading } = useFranchise();
  const [selectedPlayer, setSelectedPlayer] = useState<Player | null>(null);
  const [releasing, setReleasing] = useState<Player | null>(null);
  const [tab, setTab] = useState<RosterTab>('all');
  const [view, setView] = useState<'list' | 'grid'>('list');
  const [filters, setFilters] = useState<RosterFiltersState>(defaultFilters);

  if (isLoading || !selectedFranchise) {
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

  const tabPlayers = playersForTab(roster, tab);
  const players = filterRoster(tabPlayers, filters);
  const groups = groupByPosition(players);
  const filtered = Boolean(filters.search || filters.position || filters.positionGroup);
  const tabs: Array<[RosterTab, string, number]> = [
    ['all', 'All', rosterCounts?.total ?? 0],
    ['active', 'Active', rosterCounts?.active ?? 0],
    ['inactive', 'Inactive', rosterCounts?.inactive ?? 0],
    ['injured_reserve', 'Injured Reserve', rosterCounts?.injuredReserve ?? 0],
    ['practice_squad', 'Practice Squad', rosterCounts?.practiceSquad ?? 0],
  ];
  const viewSwitch = (
    <div role="group" aria-label="View" className="flex gap-1 rounded-lg bg-muted p-[3px]">
      {(['list', 'grid'] as const).map((mode) => (
        <button
          key={mode}
          type="button"
          aria-pressed={view === mode}
          onClick={() => setView(mode)}
          className={cn(
            VIEW_BUTTON,
            view === mode ? 'bg-card text-foreground shadow-sm' : 'text-muted-foreground'
          )}
        >
          {mode === 'list' ? <List className="h-4 w-4" /> : <LayoutGrid className="h-4 w-4" />}
          {mode === 'list' ? 'List' : 'Grid'}
        </button>
      ))}
    </div>
  );

  return (
    <div className="page" data-testid="roster-page">
      <main className="page-content mx-auto flex w-full max-w-7xl flex-col gap-4">
        {rosterCounts && <RosterSummary counts={rosterCounts} />}
        {hubRoster && (
          <div className="grid gap-4 lg:grid-cols-2 lg:items-start">
            <HqBlock title="Payroll">
              <PayrollBar {...hubRoster} />
            </HqBlock>
            <RosterHighlights roster={hubRoster} />
          </div>
        )}
        <HqBlock title="Players" bodyClassName="p-0" headerAction={viewSwitch}>
          <Tabs value={tab} onValueChange={(value) => setTab(value as RosterTab)}>
            <UnderlineTabsList
              className="px-3"
              data-testid="roster-status-tabs"
              data-tutorial-target="roster-status-tabs"
            >
              {tabs.map(([value, label, count]) => (
                <UnderlineTabsTrigger key={value} value={value}>
                  {label}
                  <span className="rounded-full bg-muted px-1.5 font-sans text-xs font-semibold normal-case tracking-normal text-muted-foreground">
                    {count}
                  </span>
                </UnderlineTabsTrigger>
              ))}
            </UnderlineTabsList>
          </Tabs>
          <RosterFilters
            filters={filters}
            onFiltersChange={setFilters}
            playerCount={players.length}
            totalCount={tabPlayers.length}
          />
          {players.length === 0 ? (
            <div className="flex flex-col items-center gap-1.5 px-4 py-12 text-center">
              <Users className="mb-2 h-10 w-10 text-muted-foreground" aria-hidden="true" />
              <p className="font-display text-lg font-semibold uppercase">No players found</p>
              <p className="text-sm text-muted-foreground">
                {filtered ? 'Try adjusting your filters' : 'No players in this category'}
              </p>
            </div>
          ) : view === 'list' ? (
            <PlayerTable groups={groups} injuries={injuries} onOpen={setSelectedPlayer} />
          ) : (
            <PlayerGrid groups={groups} injuries={injuries} onOpen={setSelectedPlayer} />
          )}
        </HqBlock>
      </main>
      <div data-tutorial-target="player-details-modal">
        <PlayerDetailsModal
          player={selectedPlayer}
          injury={selectedPlayer ? injuries[selectedPlayer.id] : undefined}
          isOpen={selectedPlayer !== null}
          onClose={() => setSelectedPlayer(null)}
          onUpdateStatus={updatePlayerStatus}
          onRelease={(player) => {
            setSelectedPlayer(null);
            setReleasing(player);
          }}
        />
      </div>
      <ReleaseDialog
        player={releasing}
        payroll={hubRoster}
        rosterCount={rosterCounts?.total ?? null}
        onClose={() => setReleasing(null)}
      />
    </div>
  );
}
