'use client';

import { useId, useState } from 'react';

import { DecisionRow } from './components/decisionRow/decisionRow';
import { PressDecisionRow } from './components/pressDecisionRow/pressDecisionRow';
import type { DecisionsStripProps } from './types';

import { JobPill } from '@game/components/job/jobPill/jobPill';
import { Card } from '@game/components/ui/card/card';
import { buildDecisionRows } from '@game/lib/career/decisionRows/buildDecisionRows';
import type { PressDecisionRow as PressRow } from '@game/lib/career/decisionRows/types';

export function DecisionsStrip({ source }: DecisionsStripProps) {
  const headingId = useId();
  const [answeredPress, setAnsweredPress] = useState<PressRow | null>(null);
  const answeredPressId = answeredPress?.press.id ?? null;
  const built = buildDecisionRows(source);
  const rows =
    answeredPress !== null && !built.some((row) => row.id === 'press')
      ? [answeredPress, ...built]
      : built;
  const waiting = rows.filter((row) => row.id !== 'press' || row.press.id !== answeredPressId);

  return (
    <Card className="overflow-hidden" role="region" aria-labelledby={headingId}>
      <div className="flex flex-wrap items-center justify-between gap-2 border-b px-4 py-3">
        <h2 id={headingId} className="text-sm font-semibold uppercase tracking-wider">
          Your decisions
        </h2>
        <JobPill tone={waiting.length > 0 ? 'mid' : 'good'}>
          {waiting.length > 0 ? `${waiting.length} waiting` : 'All clear'}
        </JobPill>
      </div>
      {rows.length === 0 ? (
        <div className="flex items-center gap-3 px-4 py-4">
          <span
            aria-hidden="true"
            className="inline-flex size-7 shrink-0 items-center justify-center rounded-full bg-green-500/15 text-green-500"
          >
            ✓
          </span>
          <div>
            <p className="text-[15px] font-semibold">Nothing waiting on you this week</p>
            <p className="mt-0.5 text-[13px] text-muted-foreground">
              No press conference, offers, contracts, draft pick or roster cut is pending.
            </p>
          </div>
        </div>
      ) : (
        <ul className="m-0 list-none p-0">
          {rows.map((row) =>
            row.id === 'press' ? (
              <PressDecisionRow
                key={row.id}
                row={row}
                answered={row.press.id === answeredPressId}
                onAnswered={() => setAnsweredPress(row)}
              />
            ) : (
              <DecisionRow key={row.id} row={row} />
            )
          )}
        </ul>
      )}
    </Card>
  );
}
