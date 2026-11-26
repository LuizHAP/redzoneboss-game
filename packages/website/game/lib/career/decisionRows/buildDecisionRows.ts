import type { HubSnapshot } from '@endzone/shared/types/hub';

import type { DecisionRow, LinkDecisionRow } from './types';

import { slotLabel } from '@game/lib/draft/slotLabel';
import { STATUS_LABELS } from '@game/lib/job/jobLabels';
import { signed } from '@game/lib/job/jobTones';
import { marketAddress } from '@game/lib/market/marketAddress';
import { gamePaths } from '@game/navigation/gamePaths';

type DecisionSource = Pick<HubSnapshot, 'press' | 'draft' | 'tradeProposals' | 'renewals' | 'job'>;

const plural = (count: number, one: string, many: string) => (count === 1 ? one : many);

function draftRow(draft: NonNullable<DecisionSource['draft']>): LinkDecisionRow {
  const base = {
    id: 'draft',
    cta: 'Draft',
    to: gamePaths.draft,
    feature: 'central.draft',
  } as const;
  if (draft.state === 'on_clock') {
    return {
      ...base,
      title: 'Draft: you are on the clock',
      detail:
        draft.currentSlot === null
          ? 'Week 1 waits for the draft'
          : `Pick ${slotLabel(draft.currentSlot)}`,
      tone: 'bad',
    };
  }
  const started = (draft.currentOverall ?? 1) > 1;
  return {
    ...base,
    title: started ? 'Draft: in progress' : 'Draft: up next',
    detail:
      draft.nextCoachSlot === null
        ? 'Week 1 starts after the draft'
        : `Your next pick: ${slotLabel(draft.nextCoachSlot)}`,
    tone: 'mid',
  };
}

export function buildDecisionRows(source: DecisionSource): DecisionRow[] {
  const { press, draft, tradeProposals, renewals, job } = source;
  const rows: DecisionRow[] = [];

  if (press !== null && press.status === 'pending') {
    rows.push({
      id: 'press',
      title: 'Press conference',
      detail: 'Expires when your next game is played',
      tone: 'bad',
      press,
    });
  }
  if (draft !== null && draft.state !== 'complete') rows.push(draftRow(draft));
  if (draft !== null && draft.rosterOver !== null) {
    rows.push({
      id: 'rosterCut',
      title: `Roster at ${draft.rosterOver.active}`,
      detail: `Cut down to ${draft.rosterOver.limit} before week 1`,
      tone: 'mid',
      cta: 'Roster',
      to: gamePaths.roster,
      feature: 'central.roster_cut',
    });
  }
  if (tradeProposals !== null && tradeProposals.count > 0) {
    const { weeksLeft, deadlineWeek } = tradeProposals.window;
    const left =
      weeksLeft === null ? '' : ` · ${weeksLeft} ${plural(weeksLeft, 'week', 'weeks')} left`;
    rows.push({
      id: 'trades',
      title: `${tradeProposals.count} ${plural(tradeProposals.count, 'trade offer', 'trade offers')} waiting`,
      detail: `Deadline: end of week ${deadlineWeek}${left}`,
      tone: 'mid',
      cta: 'Market',
      to: marketAddress('trades'),
      feature: 'central.trade_proposals',
    });
  }
  if (renewals !== null && renewals.leaving > 0) {
    rows.push({
      id: 'renewals',
      title: `${renewals.leaving} ${plural(renewals.leaving, 'player', 'players')} to renew`,
      detail:
        renewals.topLeaving === null
          ? 'They go to free agency if not renewed'
          : `${renewals.topLeaving.name} is the best leaving`,
      tone: 'mid',
      cta: 'Renewals',
      to: gamePaths.renewals,
      feature: 'central.renewals',
    });
  }
  if (job.status === 'pressure' || job.status === 'hot_seat') {
    const { owner, fans, lockerRoom } = job.deltas;
    rows.push({
      id: 'job',
      title: `Job: ${STATUS_LABELS[job.status]}`,
      detail: `Owner ${signed(owner)}, fans ${signed(fans)}, locker room ${signed(lockerRoom)} since the last game`,
      tone: job.status === 'hot_seat' ? 'bad' : 'mid',
      cta: 'Job',
      to: gamePaths.job,
      feature: 'central.job',
    });
  }
  return rows;
}
