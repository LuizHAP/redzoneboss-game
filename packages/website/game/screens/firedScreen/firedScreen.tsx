'use client';

import { useRouter } from 'next/navigation';
import { useState, useTransition } from 'react';

import { DismissalSummary } from './components/dismissalSummary/dismissalSummary';
import { OfferCard } from './components/offerCard/offerCard';
import type { FiredScreenProps } from './types';

import { gamePaths } from '@game/navigation/gamePaths';
import { acceptJobOffer } from '@game/server/actions/acceptJobOffer';

export function FiredScreen({ dismissal }: FiredScreenProps) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const { offers } = dismissal;

  const accept = (offerId: string) => {
    setError(null);
    startTransition(async () => {
      const result = await acceptJobOffer({ offerId });
      if (result.ok) {
        router.replace(gamePaths.dashboard);
        return;
      }
      setError(result.message ?? 'The offer could not be taken. Try again.');
    });
  };

  return (
    <div className="page" data-testid="fired-page">
      <main className="page-content mx-auto flex w-full max-w-7xl flex-col gap-5">
        <DismissalSummary dismissal={dismissal} />
        <div>
          <h2 className="text-sm font-semibold uppercase tracking-wider">Offers</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            {offers.length} teams want you. Pick one to continue your career; every trust meter
            restarts at 50.
          </p>
        </div>
        {error !== null && (
          <p role="alert" className="text-sm font-semibold text-red-500">
            {error}
          </p>
        )}
        <ul className="grid grid-cols-[repeat(auto-fit,minmax(280px,1fr))] gap-4">
          {offers.map((offer) => (
            <OfferCard key={offer.id} offer={offer} disabled={pending} onAccept={accept} />
          ))}
        </ul>
        <p className="text-[13px] text-muted-foreground">
          Your old team, its stats and your history stay in your career. Accepting continues the
          same league and season.
        </p>
      </main>
    </div>
  );
}
