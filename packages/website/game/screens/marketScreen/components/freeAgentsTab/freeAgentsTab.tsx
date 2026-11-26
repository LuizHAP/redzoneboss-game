import { AgentFilters } from './components/agentFilters/agentFilters';
import { AgentTable } from './components/agentTable/agentTable';
import type { FreeAgentsTabProps } from './types';

import { formatMoney } from '@game/lib/market/formatMoney';
import { needsByPosition } from '@game/lib/rosterNeeds/rosterNeeds';

function emptyText(filtered: boolean, recommended: boolean): string {
  if (recommended) {
    return 'No free agent fills a need of your roster with these filters. Show all of them.';
  }
  return filtered
    ? 'No free agent matches these filters. Loosen one of them.'
    : 'No free agents yet. The players you release, and the ones the other teams let go, show up here.';
}

export function FreeAgentsTab({ page, poolCount, onOffer }: FreeAgentsTabProps) {
  const { filters, freeAgents, cap, window, needs } = page;
  const recommended = filters.view === 'recommended';
  const filtered = filters.position !== null || filters.minOverall > 0 || filters.maxAge !== null;

  return (
    <section aria-labelledby="agents-title" className="overflow-hidden rounded-lg border bg-card">
      <div className="flex flex-wrap items-baseline justify-between gap-2 border-b px-4 py-3">
        <h2
          id="agents-title"
          className="font-display text-sm font-semibold uppercase tracking-wider"
        >
          Free agents
        </h2>
        <span className="text-[13px] text-muted-foreground">
          {poolCount !== null && <span className="mr-3">{poolCount} in the pool</span>}
          Your cap space:{' '}
          <strong className={cap.space < 0 ? 'text-red-500' : 'text-green-600 dark:text-green-400'}>
            {formatMoney(cap.space)}
          </strong>
        </span>
      </div>
      <AgentFilters filters={filters} />
      {freeAgents.length === 0 ? (
        <p className="px-4 py-10 text-center text-sm text-muted-foreground">
          {emptyText(filtered, recommended)}
        </p>
      ) : (
        <AgentTable
          agents={freeAgents}
          needs={needsByPosition(needs)}
          canOffer={window !== 'closed'}
          onOffer={onOffer}
        />
      )}
      <p className="border-t px-4 py-3 text-[13px] text-muted-foreground">
        {recommended
          ? 'Recommended lists the free agents at the positions your roster lacks: what week 1 needs first, then missing starters, then backups. Best rating first in each.'
          : "A player's ask falls the longer he stays unsigned. Players nobody signs stay in the pool, and the other 31 teams sign from it too."}
      </p>
    </section>
  );
}
