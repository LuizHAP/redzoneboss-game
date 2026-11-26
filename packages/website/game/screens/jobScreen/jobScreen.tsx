import { JOB_WEIGHTS } from '@endzone/league/domains/job/jobThresholds/jobThresholds';
import Link from 'next/link';

import { JobGoalCard } from './components/jobGoalCard/jobGoalCard';
import { JobHistoryTable } from './components/jobHistoryTable/jobHistoryTable';
import { LatestPress } from './components/latestPress/latestPress';
import { TrustChart } from './components/trustChart/trustChart';
import type { JobScreenProps } from './types';

import { JobMeter } from '@game/components/job/jobMeter/jobMeter';
import { JobPill } from '@game/components/job/jobPill/jobPill';
import { JobViewTracker } from '@game/components/job/jobViewTracker/jobViewTracker';
import { METER_LABELS, METER_NOTES, STATUS_LABELS } from '@game/lib/job/jobLabels';
import { STATUS_TONES } from '@game/lib/job/jobTones';
import { gamePaths } from '@game/navigation/gamePaths';

const METERS = ['owner', 'fans', 'lockerRoom'] as const;

function percent(weight: number): string {
  return `${Math.round(weight * 100)}%`;
}

export function JobScreen({ page, press }: JobScreenProps) {
  const { standing, strengthRank, history } = page;
  return (
    <div className="page" data-testid="job-page">
      <main className="page-content mx-auto flex w-full max-w-7xl flex-col gap-4">
        <JobViewTracker source="job_page" status={standing.status} />
        <div>
          <Link href={gamePaths.dashboard} className="text-[13px] font-semibold text-primary">
            ← HQ
          </Link>
          <div className="mt-1 flex flex-wrap items-center gap-3">
            <h1 className="font-display text-3xl font-bold uppercase tracking-wide">
              Job security
            </h1>
            <JobPill tone={STATUS_TONES[standing.status]}>{STATUS_LABELS[standing.status]}</JobPill>
          </div>
          <p className="mt-1 text-sm text-muted-foreground">
            Job score {standing.score} · owner {percent(JOB_WEIGHTS.owner)}, fans{' '}
            {percent(JOB_WEIGHTS.fans)}, locker room {percent(JOB_WEIGHTS.lockerRoom)}. Updated
            after every game of your team.
          </p>
        </div>

        <div className="grid grid-cols-[repeat(auto-fit,minmax(240px,1fr))] gap-4">
          {METERS.map((meter) => (
            <div key={meter} className="rounded-lg border bg-card p-4">
              <JobMeter
                label={METER_LABELS[meter]}
                value={standing[meter]}
                delta={standing.deltas[meter]}
                note={METER_NOTES[meter]}
              />
            </div>
          ))}
        </div>

        <div className="grid grid-cols-[repeat(auto-fit,minmax(300px,1fr))] gap-4">
          <JobGoalCard standing={standing} strengthRank={strengthRank} />
          <TrustChart history={history} />
        </div>

        {press !== null && <LatestPress press={press} />}

        <JobHistoryTable history={history} />
      </main>
    </div>
  );
}
