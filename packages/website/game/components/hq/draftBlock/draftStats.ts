import type { DraftBlockData } from '@endzone/shared/types/draft';

import type { DraftStat } from './types';

import { slotLabel } from '@game/lib/draft/slotLabel';
import { formatMoney } from '@game/lib/market/formatMoney';

export function draftStats(draft: DraftBlockData): DraftStat[] {
  const made = (draft.currentOverall ?? draft.totalPicks + 1) - 1;
  if (draft.state === 'complete') {
    const top = draft.topPick;
    return [
      {
        label: 'Rookies signed',
        value: String(draft.rookiesSigned),
        hint: '4-year slot contracts',
      },
      { label: 'Rookie payroll', value: formatMoney(draft.rookiePayroll), hint: 'On the payroll' },
      {
        label: 'Top pick',
        value: top === null ? '—' : `${top.position} · ${top.overall}`,
        hint: top === null ? 'No pick made' : `${top.name}, ${slotLabel(top.slot)}`,
      },
    ];
  }
  if (draft.state === 'on_clock') {
    return [
      {
        label: 'Now picking',
        value: draft.currentSlot === null ? '—' : slotLabel(draft.currentSlot),
        hint: 'Your pick',
      },
      {
        label: 'Picks left',
        value: String(draft.coachPicksLeft),
        hint: draft.coachPicksLeft > 1 ? 'Your picks still to make' : 'Your last pick',
      },
      { label: 'Picks made', value: String(made), hint: `of ${draft.totalPicks}` },
    ];
  }
  const next = draft.nextCoachSlot;
  const waiting = made > 0;
  return [
    {
      label: waiting ? 'Now picking' : 'First pick',
      value:
        waiting && draft.currentSlot !== null
          ? slotLabel(draft.currentSlot)
          : next === null
            ? '—'
            : `#${next.overall}`,
      hint:
        next === null ? 'No picks left' : `Your next pick: ${slotLabel(next)} (#${next.overall})`,
    },
    {
      label: 'Your picks',
      value: String(draft.coachPicksLeft),
      hint: `of ${draft.coachPickCount}`,
    },
    waiting
      ? { label: 'Picks made', value: String(made), hint: `of ${draft.totalPicks}` }
      : { label: 'Prospects', value: String(draft.classSize), hint: 'In the class' },
  ];
}
