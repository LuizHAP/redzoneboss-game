'use client';

import Link from 'next/link';

import type { WeekOneRosterBoxProps } from './types';

import { JobPill } from '@game/components/job/jobPill/jobPill';
import { marketAddress } from '@game/lib/market/marketAddress';
import { NEED_CLASS, needChipText, weekOneText } from '@game/lib/rosterNeeds/rosterNeeds';
import { cn } from '@game/lib/utils';

import { trackEvent } from '@/lib/analytics/trackEvent';

export function WeekOneRosterBox({ weekOne, needs, filters }: WeekOneRosterBoxProps) {
  return (
    <section
      aria-labelledby="week-one-title"
      className="flex flex-col gap-2.5 rounded-lg border bg-card px-4 py-3.5"
      data-testid="week-one-roster"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2
          id="week-one-title"
          className="font-display text-sm font-semibold uppercase tracking-wider"
        >
          Week 1 roster
        </h2>
        <JobPill tone="bad">Not ready</JobPill>
      </div>
      <p className="text-sm">{weekOneText(weekOne)}</p>
      <ul className="flex flex-wrap gap-1.5" aria-label="Roster needs">
        {needs.map((need) => (
          <li
            key={need.position}
            className={cn(
              'rounded-full px-2 py-0.5 text-[11px] font-bold uppercase tracking-wide',
              NEED_CLASS[need.kind]
            )}
          >
            {needChipText(need)}
          </li>
        ))}
      </ul>
      {filters.view !== 'recommended' && (
        <Link
          href={marketAddress('free_agents', { ...filters, view: 'recommended' })}
          className="self-start text-[13px] font-semibold text-primary"
          onClick={() => trackEvent('feature_used', { feature: 'market.recommended' })}
        >
          Show recommended free agents →
        </Link>
      )}
    </section>
  );
}
