'use client';

import { useState } from 'react';

import type { BigBoardProps } from './types';

import { ovrBandClass } from '@game/components/roster/ovrChip/ovrChip';
import { Button } from '@game/components/ui/button/button';
import { Card } from '@game/components/ui/card/card';
import { gradeClass } from '@game/lib/draft/gradeClass';
import { inGroup, POSITION_GROUPS } from '@game/lib/draft/positionGroups';
import { cn } from '@game/lib/utils';

const TH = 'px-2 py-2.5 font-semibold';
const SHOWN = 100;

export function BigBoard({ board, canDraft, busy, onDraft }: BigBoardProps) {
  const [group, setGroup] = useState('All');
  const rows = board.filter((prospect) => inGroup(group, prospect.position));

  return (
    <Card className="min-w-0 flex-[2_1_640px] overflow-hidden" aria-labelledby="board-title">
      <div className="flex flex-wrap items-baseline justify-between gap-2 border-b px-4 py-3">
        <h2 id="board-title" className="text-sm font-semibold uppercase tracking-wider">
          Big board
        </h2>
        <span className="text-[13px] text-muted-foreground">
          {canDraft ? 'Available prospects · pick one to draft' : 'Available prospects'}
        </span>
      </div>
      <div
        role="group"
        aria-label="Position"
        className="flex gap-1.5 overflow-x-auto border-b px-4 py-3"
      >
        {Object.keys(POSITION_GROUPS).map((label) => (
          <button
            key={label}
            type="button"
            aria-pressed={label === group}
            onClick={() => setGroup(label)}
            className={cn(
              'min-h-9 whitespace-nowrap rounded-full border px-3.5 text-[13px] font-semibold',
              label === group ? 'border-foreground bg-foreground text-background' : 'border-border'
            )}
          >
            {label}
          </button>
        ))}
      </div>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[760px] border-collapse text-sm">
          <thead>
            <tr className="text-left text-xs uppercase tracking-wider text-muted-foreground">
              <th scope="col" className={cn(TH, 'w-10 pl-4 text-right')}>
                Rank
              </th>
              <th scope="col" className={TH}>
                Prospect
              </th>
              <th scope="col" className={TH}>
                Pos
              </th>
              <th scope="col" className={cn(TH, 'text-right')}>
                Age
              </th>
              <th scope="col" className={TH}>
                OVR range
              </th>
              <th scope="col" className={TH}>
                Potential
              </th>
              <th scope="col" className={cn(TH, 'pr-4 text-right')}>
                <span className="sr-only">Action</span>
              </th>
            </tr>
          </thead>
          <tbody>
            {rows.slice(0, SHOWN).map((prospect) => (
              <tr key={prospect.id} className="border-t">
                <td className="py-2.5 pl-4 pr-2 text-right tabular-nums text-muted-foreground">
                  {prospect.rank}
                </td>
                <td className="px-2 py-2.5">
                  <span className="font-semibold">{prospect.name}</span>{' '}
                  <span className="text-xs text-muted-foreground">{prospect.college}</span>
                </td>
                <td className="px-2 py-2.5">{prospect.position}</td>
                <td className="px-2 py-2.5 text-right tabular-nums">{prospect.age}</td>
                <td className="px-2 py-2.5">
                  <span
                    className={cn(
                      'inline-flex h-6 min-w-[2.125rem] items-center justify-center rounded px-2 font-display text-sm font-bold tabular-nums',
                      ovrBandClass(Math.round((prospect.rangeLow + prospect.rangeHigh) / 2))
                    )}
                  >
                    {prospect.rangeLow}–{prospect.rangeHigh}
                  </span>
                </td>
                <td className="px-2 py-2.5">
                  <span
                    className={cn(
                      'inline-block rounded-full px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wide',
                      gradeClass(prospect.potential)
                    )}
                  >
                    {prospect.potential}
                  </span>
                </td>
                <td className="py-1.5 pl-2 pr-4 text-right">
                  {canDraft && (
                    <Button size="sm" disabled={busy} onClick={() => onDraft(prospect)}>
                      Draft
                    </Button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="border-t px-4 py-3 text-[13px] text-muted-foreground">
        The OVR range is what your scouts know: the real rating sits somewhere inside it. Potential
        grades how far a prospect can grow.
        {rows.length > SHOWN && ` Showing the best ${SHOWN} of ${rows.length}.`}
      </p>
    </Card>
  );
}
