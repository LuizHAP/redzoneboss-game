import type { TradeWindow } from '@endzone/shared/types/trade';

import type { TradeDeadlineStripProps } from './types';

import { JobPill } from '@game/components/job/jobPill/jobPill';
import { cn } from '@game/lib/utils';

function stateOf(window: TradeWindow) {
  const deadline = `the end of week ${window.deadlineWeek}`;
  if (window.state === 'closed') {
    return {
      tone: 'neutral' as const,
      tag: 'Closed',
      box: 'bg-muted',
      text: `The trade deadline passed after week ${window.deadlineWeek}. Trades open again when the season is complete.`,
    };
  }
  if (window.closesThisWeek) {
    return {
      tone: 'mid' as const,
      tag: 'Deadline week',
      box: 'border-amber-500/40 bg-amber-500/10',
      text: `Trades close after this week's games (week ${window.deadlineWeek}). Offers still waiting then expire.`,
    };
  }
  if (window.weeksLeft === null) {
    return {
      tone: 'good' as const,
      tag: 'Offseason',
      box: 'bg-card',
      text: `Trades are open. In the season they stay open until the deadline, ${deadline}.`,
    };
  }
  return {
    tone: 'good' as const,
    tag: `Week ${window.deadlineWeek - window.weeksLeft + 1}`,
    box: 'bg-card',
    text: `Trades are open until the deadline, ${deadline}: ${window.weeksLeft} ${window.weeksLeft === 1 ? 'week' : 'weeks'} left.`,
  };
}

export function TradeDeadlineStrip({ window }: TradeDeadlineStripProps) {
  const state = stateOf(window);
  return (
    <div
      role="status"
      className={cn(
        'flex flex-wrap items-center gap-x-3 gap-y-2 rounded-lg border px-4 py-3',
        state.box
      )}
    >
      <JobPill tone={state.tone}>{state.tag}</JobPill>
      <span className="text-sm">{state.text}</span>
    </div>
  );
}
