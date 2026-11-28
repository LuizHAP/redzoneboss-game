import type { AgendaLinkItem, AgendaPressItem, AgendaSource } from './types';

import { STATUS_LABELS } from '@game/lib/job/jobLabels';
import { signed } from '@game/lib/job/jobTones';
import { marketAddress } from '@game/lib/market/marketAddress';
import { gamePaths } from '@game/navigation/gamePaths';

const plural = (count: number, one: string, many: string) => (count === 1 ? one : many);

export function pressItem({ press }: AgendaSource): AgendaPressItem | null {
  if (press === null || press.status !== 'pending') return null;
  return {
    kind: 'press',
    type: 'press',
    title: 'Press conference',
    reason: 'Expires when your next game is played',
    tone: 'urgent',
    cta: 'Answer',
    press,
  };
}

export function tradesItem({ tradeProposals }: AgendaSource): AgendaLinkItem | null {
  if (tradeProposals === null || tradeProposals.count === 0) return null;
  const { count, window } = tradeProposals;
  const left =
    window.weeksLeft === null
      ? ''
      : ` · ${window.weeksLeft} ${plural(window.weeksLeft, 'week', 'weeks')} left`;
  return {
    kind: 'link',
    type: 'trades',
    title: `${count} ${plural(count, 'trade offer', 'trade offers')} waiting`,
    reason: `Deadline: end of week ${window.deadlineWeek}${left}`,
    tone: 'normal',
    cta: 'Market',
    to: marketAddress('trades'),
    feature: 'central.trade_proposals',
  };
}

export function renewalsItem({ renewals }: AgendaSource): AgendaLinkItem | null {
  if (renewals === null || renewals.leaving === 0) return null;
  return {
    kind: 'link',
    type: 'renewals',
    title: `${renewals.leaving} ${plural(renewals.leaving, 'player', 'players')} to renew`,
    reason:
      renewals.topLeaving === null
        ? 'They go to free agency if not renewed'
        : `${renewals.topLeaving.name} is the best leaving`,
    tone: 'normal',
    cta: 'Renewals',
    to: gamePaths.renewals,
    feature: 'central.renewals',
  };
}

export function jobItem({ job }: AgendaSource): AgendaLinkItem | null {
  if (job.status !== 'pressure' && job.status !== 'hot_seat') return null;
  const { owner, fans, lockerRoom } = job.deltas;
  return {
    kind: 'link',
    type: 'job',
    title: `Job: ${STATUS_LABELS[job.status]}`,
    reason: `Owner ${signed(owner)}, fans ${signed(fans)}, locker room ${signed(lockerRoom)} since the last game`,
    tone: job.status === 'hot_seat' ? 'urgent' : 'normal',
    cta: 'Job',
    to: gamePaths.job,
    feature: 'central.job',
  };
}
