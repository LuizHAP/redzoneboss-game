import Link from 'next/link';

import { draftStats } from './draftStats';
import type { DraftBlockProps } from './types';

import { HqBlock } from '@game/components/hq/hqBlock/hqBlock';
import { HqLink } from '@game/components/hq/hqLink/hqLink';
import { JobPill } from '@game/components/job/jobPill/jobPill';
import { Button } from '@game/components/ui/button/button';
import { gamePaths } from '@game/navigation/gamePaths';

const LABEL = 'text-xs font-semibold uppercase tracking-wider text-muted-foreground';

function status(draft: DraftBlockProps['draft']) {
  if (draft.state === 'complete') return { tone: 'good', label: 'Complete', link: 'See the class' };
  if (draft.state === 'on_clock') return { tone: 'bad', label: 'On the clock', link: 'Open draft' };
  const started = (draft.currentOverall ?? 1) > 1;
  return { tone: 'mid', label: started ? 'In progress' : 'Up next', link: 'Open draft' };
}

function note(draft: DraftBlockProps['draft']): string {
  if (draft.state === 'complete') {
    return draft.rosterOver === null
      ? 'The draft is over. Week 1 is open.'
      : `Roster at ${draft.rosterOver.active}: cut down to ${draft.rosterOver.limit} before week 1.`;
  }
  if (draft.state === 'on_clock') return 'You are on the clock. Week 1 waits for the draft to end.';
  return 'Week 1 starts after the draft. Free agency stays open.';
}

function cta(draft: DraftBlockProps['draft']): string | null {
  if (draft.state === 'complete') return null;
  return draft.state === 'on_clock' ? 'Make your pick' : 'Start the draft';
}

export function DraftBlock({ draft, year }: DraftBlockProps) {
  const pill = status(draft);
  const action = cta(draft);
  return (
    <HqBlock
      title={`${year} Draft`}
      headerAction={
        <div className="flex items-center gap-3">
          <JobPill tone={pill.tone as 'good' | 'mid' | 'bad'}>{pill.label}</JobPill>
          <HqLink to={gamePaths.draft} label={pill.link} feature="central.draft" />
        </div>
      }
      bodyClassName="p-0"
    >
      <div className="grid grid-cols-[repeat(auto-fit,minmax(150px,1fr))] gap-4 p-4">
        {draftStats(draft).map((stat) => (
          <div key={stat.label}>
            <div className={LABEL}>{stat.label}</div>
            <div className="font-display text-3xl font-bold leading-tight tabular-nums">
              {stat.value}
            </div>
            <div className="text-xs text-muted-foreground">{stat.hint}</div>
          </div>
        ))}
      </div>
      <div className="flex flex-wrap items-center justify-between gap-3 border-t px-4 py-3">
        <span className="text-sm text-muted-foreground">{note(draft)}</span>
        {action !== null && (
          <Button asChild className="min-h-11">
            <Link href={gamePaths.draft}>{action}</Link>
          </Button>
        )}
      </div>
    </HqBlock>
  );
}
