import type { DismissalSummaryProps } from './types';

import { JobPill } from '@game/components/job/jobPill/jobPill';
import { DISMISSAL_REASON_LABELS, GOAL_LABELS } from '@game/lib/job/jobLabels';
import { TEXT_CLASS, meterTone } from '@game/lib/job/jobTones';
import { teamResultName } from '@game/lib/teamNames/teamNames';
import { cn } from '@game/lib/utils';

export function DismissalSummary({ dismissal }: DismissalSummaryProps) {
  const { record, trust, score } = dismissal;
  const recordText = `${record.wins}–${record.losses}${record.ties > 0 ? `–${record.ties}` : ''}`;
  const values = [
    { label: 'Owner', value: trust.owner },
    { label: 'Fans', value: trust.fans },
    { label: 'Locker room', value: trust.lockerRoom },
    { label: 'Job score', value: score },
  ];
  return (
    <section
      aria-label="Dismissal"
      className="rounded-lg border border-l-4 border-l-primary bg-card p-5"
    >
      <JobPill tone="bad">{DISMISSAL_REASON_LABELS[dismissal.reason]}</JobPill>
      <h1 className="mt-2.5 font-display text-3xl font-bold uppercase tracking-wide">
        You have been dismissed by {teamResultName(dismissal.team)}
      </h1>
      <p className="mt-2 max-w-3xl text-[15px] leading-relaxed text-muted-foreground">
        The season stood at {recordText} in Week {dismissal.week}, short of the goal set before Week
        1: {GOAL_LABELS[dismissal.goal].toLowerCase()}. The owner&apos;s trust fell to {trust.owner}{' '}
        and the job score to {score}.
      </p>
      <dl className="mt-4 grid grid-cols-[repeat(auto-fit,minmax(130px,1fr))] gap-4">
        {values.map(({ label, value }) => (
          <div key={label}>
            <dt className="text-xs font-bold uppercase tracking-wide text-muted-foreground">
              {label}
            </dt>
            <dd className={cn('font-display text-3xl font-bold', TEXT_CLASS[meterTone(value)])}>
              {value}
            </dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
