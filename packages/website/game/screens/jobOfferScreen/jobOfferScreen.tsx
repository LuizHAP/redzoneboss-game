'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';

import type { JobOfferScreenProps } from './types';

import { EmployedOfferFacts } from '@game/components/job/employedOfferFacts/employedOfferFacts';
import { JobPill } from '@game/components/job/jobPill/jobPill';
import { Button } from '@game/components/ui/button/button';
import { useAnswerEmployedOffer } from '@game/hooks/useAnswerEmployedOffer/useAnswerEmployedOffer';
import { teamFullName } from '@game/lib/teamNames/teamNames';
import { gamePaths } from '@game/navigation/gamePaths';

export function JobOfferScreen({ offer }: JobOfferScreenProps) {
  const router = useRouter();
  const { answer, pending, error } = useAnswerEmployedOffer(offer.id, (status) => {
    if (status === 'declined') router.replace(gamePaths.dashboard);
  });
  const waiting = offer.status === 'waiting';
  const nickname = offer.team.name;
  const current = offer.currentTeam.name;

  return (
    <div className="page" data-testid="job-offer-page">
      <main className="page-content mx-auto flex w-full max-w-3xl flex-col gap-5">
        <section
          aria-label="Job offer"
          className="rounded-lg border border-l-4 border-l-primary bg-card p-5"
        >
          <JobPill tone={waiting ? 'bad' : 'good'}>{waiting ? 'Job offer' : 'Accepted'}</JobPill>
          <h1 className="mt-2.5 font-display text-3xl font-bold uppercase tracking-wide">
            {waiting ? `The ${nickname} want you as their coach` : `You will coach the ${nickname}`}
          </h1>
          <p className="mt-2 text-[15px] leading-relaxed text-muted-foreground">
            {waiting
              ? `They fired their coach after the regular season. Your ${current} job is safe: you coach them until this season ends, and the move happens then. An offer you leave unanswered expires.`
              : `Your answer is saved. The ${current} finish this season with you.`}
          </p>
        </section>
        <div className="rounded-lg border bg-card">
          <EmployedOfferFacts offer={offer} />
          {!waiting && (
            <p className="mx-4 mb-4 rounded-lg bg-green-500/15 px-3.5 py-3 text-sm font-semibold text-green-500">
              You move to the {teamFullName(offer.team)} when this season ends
            </p>
          )}
        </div>
        {waiting ? (
          <>
            <div className="flex flex-col gap-2 sm:flex-row">
              <Button className="flex-1" disabled={pending} onClick={() => answer('accept')}>
                Take the job
              </Button>
              <Button
                variant="outline"
                className="flex-1"
                disabled={pending}
                onClick={() => answer('decline')}
              >
                Decline
              </Button>
            </div>
            {error !== null && (
              <p role="alert" className="text-sm font-semibold text-red-500">
                {error}
              </p>
            )}
            <p className="text-[13px] text-muted-foreground">
              Declining changes nothing. Your trust meters and goal stay as they are, and you can
              keep playing the season.
            </p>
          </>
        ) : (
          <>
            <p className="text-[13px] text-muted-foreground">
              Until then you stay with the {current} and play on. Every trust meter restarts at 50
              with the {nickname}.
            </p>
            <Link
              href={gamePaths.dashboard}
              className="text-sm font-semibold text-primary hover:underline"
            >
              Back to the Central
            </Link>
          </>
        )}
      </main>
    </div>
  );
}
