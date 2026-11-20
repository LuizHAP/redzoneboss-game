'use client';

import { useRouter } from 'next/navigation';

import type { AgentFiltersProps } from './types';

import { marketAddress } from '@game/lib/market/marketAddress';
import { MAX_AGE_OPTIONS, MIN_OVERALL_OPTIONS } from '@game/lib/market/marketQuery';
import { ALL_POSITIONS } from '@game/lib/roster/rosterFilterOptions';
import { cn } from '@game/lib/utils';

import { trackEvent } from '@/lib/analytics/trackEvent';

const VIEWS = [
  { view: 'recommended', label: 'Recommended' },
  { view: 'all', label: 'All' },
] as const;

const SELECT =
  'min-h-10 min-w-[150px] rounded-md border border-input bg-background px-2.5 text-sm text-foreground';

export function AgentFilters({ filters }: AgentFiltersProps) {
  const router = useRouter();
  const change = (next: Partial<AgentFiltersProps['filters']>) =>
    router.push(marketAddress('free_agents', { ...filters, ...next }), { scroll: false });

  return (
    <div className="flex flex-wrap items-end gap-3 border-b px-4 py-3">
      <div className="flex flex-col gap-1">
        <span className="text-xs font-semibold text-muted-foreground">Show</span>
        <div
          role="group"
          aria-label="Show"
          className="inline-flex overflow-hidden rounded-md border"
        >
          {VIEWS.map(({ view, label }) => (
            <button
              key={view}
              type="button"
              aria-pressed={filters.view === view}
              onClick={() => {
                if (view === 'recommended')
                  trackEvent('feature_used', { feature: 'market.recommended' });
                change({ view });
              }}
              className={cn(
                'min-h-10 px-3.5 text-sm',
                filters.view === view
                  ? 'bg-muted font-bold text-foreground'
                  : 'font-medium text-muted-foreground'
              )}
            >
              {label}
            </button>
          ))}
        </div>
      </div>
      <label className="flex flex-col gap-1 text-xs font-semibold text-muted-foreground">
        Position
        <select
          className={SELECT}
          value={filters.position ?? ''}
          onChange={(event) => change({ position: event.target.value || null })}
        >
          <option value="">All positions</option>
          {ALL_POSITIONS.map((position) => (
            <option key={position} value={position}>
              {position}
            </option>
          ))}
        </select>
      </label>
      <label className="flex flex-col gap-1 text-xs font-semibold text-muted-foreground">
        Minimum OVR
        <select
          className={SELECT}
          value={filters.minOverall}
          onChange={(event) => change({ minOverall: Number(event.target.value) })}
        >
          <option value={0}>Any</option>
          {MIN_OVERALL_OPTIONS.map((value) => (
            <option key={value} value={value}>
              {value}+
            </option>
          ))}
        </select>
      </label>
      <label className="flex flex-col gap-1 text-xs font-semibold text-muted-foreground">
        Maximum age
        <select
          className={SELECT}
          value={filters.maxAge ?? ''}
          onChange={(event) =>
            change({ maxAge: event.target.value === '' ? null : Number(event.target.value) })
          }
        >
          <option value="">Any</option>
          {MAX_AGE_OPTIONS.map((value) => (
            <option key={value} value={value}>
              {value} or younger
            </option>
          ))}
        </select>
      </label>
    </div>
  );
}
