import { JobFactorRow } from './components/jobFactorRow/jobFactorRow';
import type { JobBlockProps } from './types';

import { HqBlock } from '@game/components/hq/hqBlock/hqBlock';
import { HqLink } from '@game/components/hq/hqLink/hqLink';
import { JobMeter } from '@game/components/job/jobMeter/jobMeter';
import { JobPill } from '@game/components/job/jobPill/jobPill';
import { JobViewTracker } from '@game/components/job/jobViewTracker/jobViewTracker';
import { GOAL_LABELS, METER_LABELS, POSITION_LABELS, STATUS_LABELS } from '@game/lib/job/jobLabels';
import { POSITION_TONES, STATUS_TONES } from '@game/lib/job/jobTones';
import { gamePaths } from '@game/navigation/gamePaths';

export function JobBlock({ job }: JobBlockProps) {
  return (
    <HqBlock
      title="Job security"
      bodyClassName="p-0"
      headerAction={
        <div className="flex items-center gap-3">
          <JobPill tone={STATUS_TONES[job.status]}>{STATUS_LABELS[job.status]}</JobPill>
          <HqLink to={gamePaths.job} label="Job details" feature="central.job" />
        </div>
      }
    >
      <JobViewTracker source="central" status={job.status} />
      <div className="grid grid-cols-[repeat(auto-fit,minmax(130px,1fr))] gap-4 p-4">
        <JobMeter
          label={METER_LABELS.owner}
          value={job.owner}
          delta={job.deltas.owner}
          size="small"
        />
        <JobMeter label={METER_LABELS.fans} value={job.fans} delta={job.deltas.fans} size="small" />
        <JobMeter
          label={METER_LABELS.lockerRoom}
          value={job.lockerRoom}
          delta={job.deltas.lockerRoom}
          size="small"
        />
      </div>
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2 border-t px-4 py-3">
        <span className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
          Season goal
        </span>
        <span className="font-display text-base font-semibold">{GOAL_LABELS[job.goal]}</span>
        <JobPill tone={POSITION_TONES[job.goalPosition]}>
          {POSITION_LABELS[job.goalPosition]}
        </JobPill>
        <span className="ml-auto text-[13px] text-muted-foreground">
          {job.wins} {job.wins === 1 ? 'win' : 'wins'} now · {job.expectedWins.toFixed(1)} expected
        </span>
      </div>
      {job.factors.length > 0 && (
        <ul>
          {job.factors.slice(0, 3).map((factor) => (
            <JobFactorRow key={`${factor.week}-${factor.meter}-${factor.code}`} factor={factor} />
          ))}
        </ul>
      )}
    </HqBlock>
  );
}
