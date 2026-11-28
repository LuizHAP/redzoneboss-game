'use client';

import { Check } from 'lucide-react';
import { useId, useState } from 'react';

import { AgendaLinkRow } from './components/agendaLinkRow/agendaLinkRow';
import { AgendaPressRow } from './components/agendaPressRow/agendaPressRow';
import { useAgendaShown } from './hooks/useAgendaShown';
import type { AgendaCardProps, AnsweredPress } from './types';

import { JobPill } from '@game/components/job/jobPill/jobPill';
import { Card } from '@game/components/ui/card/card';
import type { AgendaItem } from '@game/server/data/hub/agenda/types';

export function AgendaCard({ agenda, week, readId }: AgendaCardProps) {
  const headingId = useId();
  useAgendaShown({ agenda, week, readId });
  const [answeredInRead, setAnswered] = useState<AnsweredPress | null>(null);
  const answered = answeredInRead?.readId === readId ? answeredInRead : null;
  const answeredId = answered?.pressId ?? null;
  const { items } = agenda;
  const isPending = (item: AgendaItem) => item.kind !== 'press' || item.press.id !== answeredId;
  const pending = items.filter(isPending).length;
  const positionOf = (index: number) => items.slice(0, index + 1).filter(isPending).length;

  return (
    <Card className="overflow-hidden" role="region" aria-labelledby={headingId}>
      <div className="flex flex-wrap items-center justify-between gap-2 border-b px-4 py-3">
        <h2 id={headingId} className="text-sm font-semibold uppercase tracking-wider">
          This week
        </h2>
        <JobPill tone={pending > 0 ? 'mid' : 'good'}>
          {pending > 0 ? `${pending} pending` : 'All clear'}
        </JobPill>
      </div>
      {items.length === 0 ? (
        <div className="flex items-center gap-3 px-4 py-[18px]">
          <span
            aria-hidden="true"
            className="inline-flex size-7 shrink-0 items-center justify-center rounded-full bg-green-500/15 text-green-500"
          >
            <Check className="size-4" strokeWidth={3} />
          </span>
          <p className="text-[15px] font-semibold">Nothing pending. Advance the week.</p>
        </div>
      ) : (
        <ul className="m-0 list-none p-0">
          {items.map((item, index) =>
            item.kind === 'press' ? (
              <AgendaPressRow
                key={item.press.id}
                item={item}
                position={positionOf(index)}
                itemCount={pending}
                answered={item.press.id === answeredId}
                onAnswered={() => setAnswered({ pressId: item.press.id, readId })}
              />
            ) : (
              <AgendaLinkRow
                key={item.type}
                item={item}
                position={positionOf(index)}
                itemCount={pending}
              />
            )
          )}
        </ul>
      )}
    </Card>
  );
}
