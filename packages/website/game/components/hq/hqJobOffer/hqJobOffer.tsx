'use client';

import Link from 'next/link';

import type { HqJobOfferProps } from './types';

import { EmployedOfferFacts } from '@game/components/job/employedOfferFacts/employedOfferFacts';
import { JobPill } from '@game/components/job/jobPill/jobPill';
import { Button } from '@game/components/ui/button/button';
import { Card } from '@game/components/ui/card/card';
import { useAnswerEmployedOffer } from '@game/hooks/useAnswerEmployedOffer/useAnswerEmployedOffer';
import { teamFullName } from '@game/lib/teamNames/teamNames';
import { gamePaths } from '@game/navigation/gamePaths';

import { trackEvent } from '@/lib/analytics/trackEvent';

export function HqJobOffer({ offer }: HqJobOfferProps) {
  const { answer, pending, error } = useAnswerEmployedOffer(offer.id);
  const waiting = offer.status === 'waiting';

  return (
    <Card className="overflow-hidden border-l-4 border-l-primary">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b px-4 py-3">
        <div className="flex items-center gap-2.5">
          <h2 className="text-sm font-semibold uppercase tracking-wider">Job offer</h2>
          <JobPill tone={waiting ? 'bad' : 'good'}>{waiting ? 'Waiting' : 'Accepted'}</JobPill>
        </div>
        <Link
          href={gamePaths.jobOffer}
          onClick={() => trackEvent('feature_used', { feature: 'central.job_offer' })}
          className="text-[13px] font-semibold text-primary hover:underline"
        >
          Offer details<span aria-hidden="true"> →</span>
        </Link>
      </div>
      <EmployedOfferFacts offer={offer} />
      {waiting ? (
        <>
          <p className="border-t px-4 py-3 text-[13px] text-muted-foreground">
            You keep coaching the {offer.currentTeam.name} until the season ends. Accepting moves
            you then; no answer lets the offer expire.
          </p>
          <div className="flex flex-wrap gap-2 px-4 pb-4">
            <Button className="flex-1 basis-36" disabled={pending} onClick={() => answer('accept')}>
              Take the job
            </Button>
            <Button
              variant="outline"
              className="flex-1 basis-36"
              disabled={pending}
              onClick={() => answer('decline')}
            >
              Decline
            </Button>
          </div>
          {error !== null && (
            <p role="alert" className="px-4 pb-4 text-sm font-semibold text-red-500">
              {error}
            </p>
          )}
        </>
      ) : (
        <p className="mx-4 mb-4 rounded-lg bg-green-500/15 px-3.5 py-3 text-sm font-semibold text-green-500">
          You move to the {teamFullName(offer.team)} when this season ends
        </p>
      )}
    </Card>
  );
}
