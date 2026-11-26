'use client';

import { useId, useState } from 'react';

import type { PressDecisionRowProps } from './types';

import { ROW_CLASS, TONE_DOT } from '@game/components/hq/decisionsStrip/decisionsStrip.constants';
import { PressViewTracker } from '@game/components/hq/pressBlock/components/pressViewTracker/pressViewTracker';
import { PressBlock } from '@game/components/hq/pressBlock/pressBlock';
import { cn } from '@game/lib/utils';

export function PressDecisionRow({ row, answered, onAnswered }: PressDecisionRowProps) {
  const [open, setOpen] = useState(false);
  const regionId = useId();
  const label = answered ? (open ? 'Hide' : 'Show') : 'Answer here';

  return (
    <li className="border-t first:border-t-0">
      <div className={cn(ROW_CLASS, 'border-t-0')}>
        <span
          aria-hidden="true"
          className={cn('size-2 shrink-0 rounded-full', TONE_DOT[row.tone])}
        />
        <span className="min-w-0 flex-1 basis-48">
          <span className="font-semibold">
            {answered ? 'Press conference answered' : row.title}
          </span>
          <span className="text-muted-foreground">
            {' '}
            · {answered ? 'Its effect is on the Job page' : row.detail}
          </span>
        </span>
        <button
          type="button"
          aria-expanded={open}
          aria-controls={regionId}
          onClick={() => setOpen((value) => !value)}
          className="inline-flex min-h-11 items-center whitespace-nowrap text-[13px] font-semibold text-primary hover:underline lg:min-h-8"
        >
          {label}
          {!answered && <span aria-hidden="true"> →</span>}
        </button>
      </div>
      <PressViewTracker questionId={row.press.id} kind={row.press.kind} />
      <div id={regionId} hidden={!open} className="border-t">
        <PressBlock press={row.press} onAnswered={onAnswered} />
      </div>
    </li>
  );
}
