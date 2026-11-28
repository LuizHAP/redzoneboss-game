import type { PressView } from '@endzone/shared/types/press';

import { makePressView } from './pressView';

import type {
  Agenda,
  AgendaItem,
  AgendaLinkItem,
  AgendaPressItem,
} from '@game/server/data/hub/agenda/types';

export function makeLinkItem(overrides: Partial<AgendaLinkItem> = {}): AgendaLinkItem {
  return {
    kind: 'link',
    type: 'trades',
    title: '2 trade offers waiting',
    reason: 'Deadline: end of week 9 · 2 weeks left',
    tone: 'normal',
    cta: 'Market',
    to: '/play/market?tab=trades',
    feature: 'central.trade_proposals',
    ...overrides,
  };
}

export function makePressItem(press: PressView = makePressView()): AgendaPressItem {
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

export function makeAgenda(items: AgendaItem[], pendingCount = items.length): Agenda {
  return { items, pendingCount };
}
