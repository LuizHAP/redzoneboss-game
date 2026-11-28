import { describe, expect, it } from 'vitest';

import { jobItem, pressItem, renewalsItem, tradesItem } from './decisionItems';
import type { AgendaSource } from './types';

import { makeHubSnapshot } from '@game/__tests__/mocks/hubSnapshot';
import { makeJobStanding } from '@game/__tests__/mocks/jobStanding';
import { makeRenewalsBlock, makeTradeProposals } from '@game/__tests__/mocks/pendingDecisions';
import { makeAnsweredPressView, makePressView } from '@game/__tests__/mocks/pressView';

function sourceWith(overrides: Partial<AgendaSource> = {}): AgendaSource {
  return { ...makeHubSnapshot(), firstGamePending: false, ...overrides };
}

describe('the press item', () => {
  it('carries a pending question, answered in place', () => {
    const press = makePressView();
    expect(pressItem(sourceWith({ press }))).toEqual({
      kind: 'press',
      type: 'press',
      title: 'Press conference',
      reason: 'Expires when your next game is played',
      tone: 'urgent',
      cta: 'Answer',
      press,
    });
  });

  it('is absent with no question or an answered one', () => {
    expect(pressItem(sourceWith())).toBeNull();
    expect(pressItem(sourceWith({ press: makeAnsweredPressView() }))).toBeNull();
  });
});

describe('the trades item', () => {
  it('links the offers to the Trades tab with the weeks left', () => {
    expect(tradesItem(sourceWith({ tradeProposals: makeTradeProposals() }))).toEqual({
      kind: 'link',
      type: 'trades',
      title: '2 trade offers waiting',
      reason: 'Deadline: end of week 9 · 2 weeks left',
      tone: 'normal',
      cta: 'Market',
      to: '/play/market?tab=trades',
      feature: 'central.trade_proposals',
    });
  });

  it('says one offer and one week, or no weeks left when unknown', () => {
    const one = makeTradeProposals({
      count: 1,
      window: { state: 'open', deadlineWeek: 9, closesThisWeek: false, weeksLeft: 1 },
    });
    expect(tradesItem(sourceWith({ tradeProposals: one }))).toMatchObject({
      title: '1 trade offer waiting',
      reason: 'Deadline: end of week 9 · 1 week left',
    });
    const open = makeTradeProposals({
      window: { state: 'open', deadlineWeek: 9, closesThisWeek: false, weeksLeft: null },
    });
    expect(tradesItem(sourceWith({ tradeProposals: open }))?.reason).toBe(
      'Deadline: end of week 9'
    );
  });

  it('is absent with no offer or a closed window', () => {
    expect(tradesItem(sourceWith())).toBeNull();
    expect(tradesItem(sourceWith({ tradeProposals: makeTradeProposals({ count: 0 }) }))).toBeNull();
  });
});

describe('the renewals item', () => {
  it('links the renewals with the best leaving player', () => {
    expect(renewalsItem(sourceWith({ renewals: makeRenewalsBlock() }))).toEqual({
      kind: 'link',
      type: 'renewals',
      title: '3 players to renew',
      reason: 'Marcus Bell is the best leaving',
      tone: 'normal',
      cta: 'Renewals',
      to: '/play/renewals',
      feature: 'central.renewals',
    });
  });

  it('says one player and free agency when no best player is known', () => {
    const one = makeRenewalsBlock({ leaving: 1, topLeaving: null });
    expect(renewalsItem(sourceWith({ renewals: one }))).toMatchObject({
      title: '1 player to renew',
      reason: 'They go to free agency if not renewed',
    });
  });

  it('is absent with no renewals or none leaving', () => {
    expect(renewalsItem(sourceWith())).toBeNull();
    expect(renewalsItem(sourceWith({ renewals: makeRenewalsBlock({ leaving: 0 }) }))).toBeNull();
  });
});

describe('the job item', () => {
  const deltas = { owner: 2, fans: -1, lockerRoom: 0 };

  it('warns under pressure, normal tone', () => {
    const job = makeJobStanding({ status: 'pressure', deltas });
    expect(jobItem(sourceWith({ job }))).toEqual({
      kind: 'link',
      type: 'job',
      title: 'Job: Under pressure',
      reason: 'Owner +2, fans -1, locker room 0 since the last game',
      tone: 'normal',
      cta: 'Job',
      to: '/play/job',
      feature: 'central.job',
    });
  });

  it('warns on the hot seat, urgent tone', () => {
    const job = makeJobStanding({ status: 'hot_seat', deltas });
    expect(jobItem(sourceWith({ job }))).toMatchObject({ title: 'Job: Hot seat', tone: 'urgent' });
  });

  it('is absent while the job is stable', () => {
    expect(jobItem(sourceWith({ job: makeJobStanding({ status: 'stable' }) }))).toBeNull();
  });
});
