import { describe, expect, it } from 'vitest';

import { AGENDA_RULES } from './agendaRules';
import { buildAgenda } from './buildAgenda';
import type { AgendaRule, AgendaSource } from './types';

import { makeEmployedOffer } from '@game/__tests__/mocks/employedOffer';
import { makeHubSnapshot } from '@game/__tests__/mocks/hubSnapshot';
import { makeJobStanding } from '@game/__tests__/mocks/jobStanding';
import {
  makeDraftBlock,
  makeRenewalsBlock,
  makeTradeProposals,
} from '@game/__tests__/mocks/pendingDecisions';
import { makePressView } from '@game/__tests__/mocks/pressView';

import type { AgendaItemType } from '@/lib/analytics/eventProperties';

const snapshot = makeHubSnapshot();

const nothing: AgendaSource = {
  ...snapshot,
  weekCard: { ...snapshot.weekCard!, state: 'weekDone' },
  press: null,
  tradeProposals: null,
  renewals: null,
  draft: null,
  job: makeJobStanding(),
  firstGamePending: false,
  employedOffer: null,
};

const pending = {
  game: { weekCard: snapshot.weekCard },
  press: { press: makePressView() },
  trades: { tradeProposals: makeTradeProposals() },
  renewals: { renewals: makeRenewalsBlock() },
  draft: { draft: makeDraftBlock({ state: 'on_clock' }) },
  roster_cut: {
    draft: makeDraftBlock({ state: 'complete', rosterOver: { active: 56, limit: 53 } }),
  },
  job_offer: { employedOffer: makeEmployedOffer() },
  job: { job: makeJobStanding({ status: 'hot_seat' }) },
} satisfies Record<string, Partial<AgendaSource>>;

const types = (source: AgendaSource) => buildAgenda(source).items.map((item) => item.type);

describe('the agenda, one type alone', () => {
  it.each(Object.entries(pending))('lists only the %s item', (type, patch) => {
    const agenda = buildAgenda({ ...nothing, ...patch });
    expect(agenda.items.map((item) => item.type)).toEqual([type]);
    expect(agenda.pendingCount).toBe(1);
  });
});

describe('the agenda, everything pending', () => {
  const withGame: AgendaSource = {
    ...nothing,
    ...pending.game,
    ...pending.press,
    ...pending.trades,
    ...pending.renewals,
    ...pending.roster_cut,
    ...pending.job,
  };

  it('keeps the urgency order and cuts to five, counting the rest', () => {
    const agenda = buildAgenda(withGame);
    expect(agenda.items.map((item) => item.type)).toEqual([
      'game',
      'press',
      'trades',
      'renewals',
      'roster_cut',
    ]);
    expect(agenda.pendingCount).toBe(6);
  });

  it('lists the draft in place of the game while it is open', () => {
    const draft = makeDraftBlock({ rosterOver: { active: 56, limit: 53 } });
    expect(types({ ...withGame, draft })).toEqual([
      'press',
      'trades',
      'renewals',
      'draft',
      'roster_cut',
    ]);
    expect(buildAgenda({ ...withGame, draft }).pendingCount).toBe(6);
  });

  it('lists the job offer after the roster cut and before the job, and still cuts from the end', () => {
    const all = { ...withGame, ...pending.job_offer };

    expect(types({ ...all, ...pending.press, press: null })).toEqual([
      'game',
      'trades',
      'renewals',
      'roster_cut',
      'job_offer',
    ]);
    expect(buildAgenda(all).items.map((item) => item.type)).toEqual([
      'game',
      'press',
      'trades',
      'renewals',
      'roster_cut',
    ]);
    expect(buildAgenda(all).pendingCount).toBe(7);
  });

  it('gives the same agenda for the same input', () => {
    expect(buildAgenda(withGame)).toEqual(buildAgenda(withGame));
  });
});

describe('the agenda, first game', () => {
  it('lists the first game then the press conference, and no week game', () => {
    const agenda = buildAgenda({
      ...nothing,
      ...pending.game,
      ...pending.press,
      firstGamePending: true,
    });

    expect(agenda.items.map((item) => item.type)).toEqual(['first_game', 'press']);
    expect(agenda.items[0]?.title).toBe('Play your first game');
  });
});

describe('the agenda, nothing pending', () => {
  it('has no item and nothing pending', () => {
    expect(buildAgenda(nothing)).toEqual({ items: [], pendingCount: 0 });
  });
});

describe('the agenda, a new rule', () => {
  it('lists the new item last and counts it', () => {
    const tagRule: AgendaRule = () => ({
      kind: 'link',
      type: 'franchise_tag' as AgendaItemType,
      title: 'Franchise tag deadline',
      reason: 'Tag a player before week 2',
      tone: 'normal',
      cta: 'Roster',
      to: '/play/roster',
      feature: null,
    });

    const agenda = buildAgenda({ ...nothing, ...pending.press }, [...AGENDA_RULES, tagRule]);

    expect(agenda.items.map((item) => item.title)).toEqual([
      'Press conference',
      'Franchise tag deadline',
    ]);
    expect(agenda.pendingCount).toBe(2);
  });
});
