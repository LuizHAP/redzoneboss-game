'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';

import { CapStrip } from './components/capStrip/capStrip';
import { ExpiringList } from './components/expiringList/expiringList';
import { RenewalOfferPanel } from './components/offerPanel/offerPanel';
import { RenewalsViewTracker } from './components/renewalsViewTracker/renewalsViewTracker';
import type { RenewalsScreenProps } from './types';

import { JobPill } from '@game/components/job/jobPill/jobPill';
import { gamePaths } from '@game/navigation/gamePaths';

export function RenewalsScreen({ page }: RenewalsScreenProps) {
  const router = useRouter();
  const first = page.rows.find((row) => row.status !== 'renewed') ?? page.rows[0];
  const [selectedId, setSelectedId] = useState(first?.playerId ?? null);
  const row = page.rows.find((candidate) => candidate.playerId === selectedId) ?? first;

  return (
    <div className="page" data-testid="renewals-page">
      <main className="page-content mx-auto flex w-full max-w-7xl flex-col gap-4">
        <RenewalsViewTracker state={page.window === 'open' ? 'open' : 'closed'} />
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <Link href={gamePaths.dashboard} className="text-[13px] font-semibold text-primary">
              ← HQ
            </Link>
            <h1 className="mt-1 font-display text-3xl font-bold uppercase tracking-wide">
              Renewals
            </h1>
            <p className="mt-1 text-sm text-muted-foreground">
              New contracts start with the {page.year} season. Players you do not renew go to free
              agency when you start it.
            </p>
          </div>
          <JobPill tone={page.window === 'open' ? 'good' : 'mid'}>
            {page.window === 'open' ? 'Renewals open' : 'Closed'}
          </JobPill>
        </div>
        <CapStrip page={page} />
        <div className="flex flex-wrap items-start gap-4">
          <ExpiringList
            rows={page.rows}
            selectedId={row?.playerId ?? null}
            onSelect={setSelectedId}
          />
          {row !== undefined && (
            <RenewalOfferPanel
              key={row.playerId}
              page={page}
              row={row}
              onAnswered={() => router.refresh()}
            />
          )}
        </div>
      </main>
    </div>
  );
}
