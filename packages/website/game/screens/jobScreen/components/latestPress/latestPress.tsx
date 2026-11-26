import type { LatestPressProps } from './types';

import { HqBlock } from '@game/components/hq/hqBlock/hqBlock';
import { PressAnsweredPanel } from '@game/components/hq/pressBlock/components/pressAnsweredPanel/pressAnsweredPanel';
import { JobPill } from '@game/components/job/jobPill/jobPill';
import { KIND_LABELS, weekLabel } from '@game/lib/press/pressLabels';

export function LatestPress({ press }: LatestPressProps) {
  if (press.answered === null) return null;

  return (
    <HqBlock
      title="Press conference"
      bodyClassName="p-0"
      headerAction={
        <div className="flex items-center gap-3">
          <JobPill tone="good">Answered</JobPill>
          <span className="text-[13px] text-muted-foreground">{weekLabel(press.week)}</span>
        </div>
      }
    >
      <div className="p-4">
        <p className="text-[11px] font-bold uppercase tracking-wide text-muted-foreground">
          {KIND_LABELS[press.kind]}
        </p>
        <p className="mt-1.5 text-[17px] font-semibold leading-snug">{press.question}</p>
      </div>
      <PressAnsweredPanel answered={press.answered} />
    </HqBlock>
  );
}
