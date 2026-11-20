'use client';

import { useState } from 'react';

import type { BigBoardProps } from './types';

import { NeedBadge } from '@game/components/roster/needBadge/needBadge';
import { ovrBandClass } from '@game/components/roster/ovrChip/ovrChip';
import { Button } from '@game/components/ui/button/button';
import { Card } from '@game/components/ui/card/card';
import { gradeClass } from '@game/lib/draft/gradeClass';
import { inGroup, POSITION_GROUPS } from '@game/lib/draft/positionGroups';
import { NEED_ORDER, needsByPosition } from '@game/lib/rosterNeeds/rosterNeeds';
import { cn } from '@game/lib/utils';

import { trackEvent } from '@/lib/analytics/trackEvent';

const TH = 'px-2 py-2.5 font-semibold';
const SHOWN = 100;

const RECOMMENDED = 'Recommended';
const GROUPS = [RECOMMENDED, ...Object.keys(POSITION_GROUPS)];

export function BigBoard({ board, needs, canDraft, busy, onDraft }: BigBoardProps) {
  const [group, setGroup] = useState('All');
  const needOf = needsByPosition(needs);
  const rows =
    group === RECOMMENDED
      ? board
          .filter((prospect) => needOf.has(prospect.position))
          .sort(
            (a, b) =>
              NEED_ORDER[needOf.get(a.position)!.kind] - NEED_ORDER[needOf.get(b.position)!.kind] ||
              a.rank - b.rank
          )
      : board.filter((prospect) => inGroup(group, prospect.position));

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
        {GROUPS.map((label) => (
          <button
            key={label}
            type="button"
            aria-pressed={label === group}
            onClick={() => {
              if (label === RECOMMENDED)
                trackEvent('feature_used', { feature: 'draft.recommended' });
              setGroup(label);
            }}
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
                  <span className="text-xs text-muted-foreground">{prospect.college}</span>{' '}
                  {needOf.has(prospect.position) && (
                    <NeedBadge need={needOf.get(prospect.position)!} />
                  )}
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
        {group === RECOMMENDED
          ? 'Recommended shows the prospects at the positions your roster lacks: what week 1 needs first, then missing starters, then backups, in board order.'
          : 'The OVR range is what your scouts know: the real rating sits somewhere inside it. Potential grades how far a prospect can grow.'}
        {rows.length > SHOWN && ` Showing the best ${SHOWN} of ${rows.length}.`}
      </p>
    </Card>
  );
}
