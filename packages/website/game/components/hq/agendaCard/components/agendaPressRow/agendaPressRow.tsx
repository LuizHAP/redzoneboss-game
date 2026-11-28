'use client';

import { useId, useState } from 'react';

import type { AgendaPressRowProps } from './types';

import {
  ROW_ACTION_CLASS,
  ROW_CLASS,
  ROW_REASON_CLASS,
  ROW_TEXT_CLASS,
  ROW_TITLE_CLASS,
  TONE_DOT,
} from '@game/components/hq/agendaCard/agendaCard.constants';
import { PressViewTracker } from '@game/components/hq/pressBlock/components/pressViewTracker/pressViewTracker';
import { PressBlock } from '@game/components/hq/pressBlock/pressBlock';
import { cn } from '@game/lib/utils';

import { trackEvent } from '@/lib/analytics/trackEvent';

export function AgendaPressRow({
  item,
  position,
  itemCount,
  answered,
  onAnswered,
}: AgendaPressRowProps) {
  const [open, setOpen] = useState(false);
  const [opened, setOpened] = useState(false);
  const regionId = useId();
  const label = answered ? (open ? 'Hide' : 'Show') : item.cta;

  function toggle() {
    if (!open && !answered && !opened) {
      setOpened(true);
      trackEvent('agenda_item_opened', { item: item.type, position, item_count: itemCount });
    }
    setOpen(!open);
  }

  return (
    <li className="border-t first:border-t-0">
      <div className={cn(ROW_CLASS, 'border-t-0')}>
        <span
          aria-hidden="true"
          className={cn('size-2 shrink-0 rounded-full', TONE_DOT[item.tone])}
        />
        <span className={ROW_TEXT_CLASS}>
          <span className={ROW_TITLE_CLASS}>
            {answered ? 'Press conference answered' : item.title}
          </span>
          <span className="hidden text-muted-foreground sm:inline"> · </span>
          <span className={ROW_REASON_CLASS}>
            {answered ? 'Its effect is on the Job page' : item.reason}
          </span>
        </span>
        <button
          type="button"
          aria-expanded={open}
          aria-controls={regionId}
          onClick={toggle}
          className={ROW_ACTION_CLASS}
        >
          {label}
          {!answered && <span aria-hidden="true"> →</span>}
        </button>
      </div>
      <PressViewTracker questionId={item.press.id} kind={item.press.kind} />
      <div id={regionId} hidden={!open} className="border-t">
        <PressBlock press={item.press} onAnswered={onAnswered} />
      </div>
    </li>
  );
}
