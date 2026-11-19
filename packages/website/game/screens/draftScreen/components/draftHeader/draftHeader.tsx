import type { DraftState } from '@endzone/shared/types/draft';
import Link from 'next/link';

import { JobPill } from '@game/components/job/jobPill/jobPill';
import { gamePaths } from '@game/navigation/gamePaths';

interface DraftHeaderProps {
  year: number;
  state: DraftState;
  made: number;
  total: number;
  classSize: number;
}

export function DraftHeader({ year, state, made, total, classSize }: DraftHeaderProps) {
  const tone = state === 'on_clock' ? 'bad' : state === 'complete' ? 'good' : 'mid';
  const label =
    state === 'on_clock' ? 'On the clock' : state === 'complete' ? 'Complete' : 'In progress';
  return (
    <div className="flex flex-wrap items-center justify-between gap-3">
      <div>
        <Link href={gamePaths.dashboard} className="text-[13px] font-semibold text-primary">
          ← HQ
        </Link>
        <h1 className="mt-1 font-display text-3xl font-bold uppercase tracking-wide">
          {year} Draft
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          7 rounds, {total} picks, {classSize} prospects. Week 1 starts when the draft is over.
        </p>
      </div>
      <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
        <JobPill tone={tone}>{label}</JobPill>
        <span className="text-[13px] text-muted-foreground">
          {state === 'complete' ? `All ${total} picks made` : `${made} of ${total} picks made`}
        </span>
      </div>
    </div>
  );
}
