import { describe, expect, it } from 'vitest';

import { buildDecisionRows } from './buildDecisionRows';

import { makeJobStanding } from '@game/__tests__/mocks/jobStanding';
import {
  makeDraftBlock,
  makeRenewalsBlock,
  makeTradeProposals,
} from '@game/__tests__/mocks/pendingDecisions';
import { makeAnsweredPressView, makePressView } from '@game/__tests__/mocks/pressView';

const none = {
  press: null,
  draft: null,
  tradeProposals: null,
  renewals: null,
  job: makeJobStanding(),
};

const onClock = makeDraftBlock({
  state: 'on_clock',
  currentOverall: 14,
  currentSlot: { overall: 14, round: 1, pickInRound: 14 },
});

const overLimit = makeDraftBlock({
  state: 'complete',
  currentOverall: null,
  currentSlot: null,
  nextCoachSlot: null,
  rosterOver: { active: 56, limit: 53 },
});

describe('buildDecisionRows, one state alone', () => {
  it('builds the press row for a pending question', () => {
    const press = makePressView();
    expect(buildDecisionRows({ ...none, press })).toEqual([
      {
        id: 'press',
        title: 'Press conference',
        detail: 'Expires when your next game is played',
        tone: 'bad',
        press,
      },
    ]);
  });

  it('builds the draft row on the clock, in progress and up next', () => {
    expect(buildDecisionRows({ ...none, draft: onClock })).toEqual([
      {
        id: 'draft',
        title: 'Draft: you are on the clock',
        detail: 'Pick 1.14',
        tone: 'bad',
        cta: 'Draft',
        to: '/play/draft',
        feature: 'central.draft',
      },
    ]);
    const inProgress = makeDraftBlock({ currentOverall: 9 });
    expect(buildDecisionRows({ ...none, draft: inProgress })).toEqual([
      expect.objectContaining({
        title: 'Draft: in progress',
        detail: 'Your next pick: 1.14',
        tone: 'mid',
      }),
    ]);
    expect(buildDecisionRows({ ...none, draft: makeDraftBlock() })).toEqual([
      expect.objectContaining({ title: 'Draft: up next', detail: 'Your next pick: 1.14' }),
    ]);
  });

  it('says week 1 waits when the draft has no slot to name', () => {
    const noSlots = makeDraftBlock({ nextCoachSlot: null });
    expect(buildDecisionRows({ ...none, draft: noSlots })[0]).toMatchObject({
      detail: 'Week 1 starts after the draft',
    });
    const clockNoSlot = { ...onClock, currentSlot: null };
    expect(buildDecisionRows({ ...none, draft: clockNoSlot })[0]).toMatchObject({
      detail: 'Week 1 waits for the draft',
    });
  });

  it('builds the roster cut row for a roster over the limit', () => {
    expect(buildDecisionRows({ ...none, draft: overLimit })).toEqual([
      {
        id: 'rosterCut',
        title: 'Roster at 56',
        detail: 'Cut down to 53 before week 1',
        tone: 'mid',
        cta: 'Roster',
        to: '/play/roster',
        feature: 'central.roster_cut',
      },
    ]);
  });

  it('builds the trade row with and without the weeks left', () => {
    expect(buildDecisionRows({ ...none, tradeProposals: makeTradeProposals() })).toEqual([
      {
        id: 'trades',
        title: '2 trade offers waiting',
        detail: 'Deadline: end of week 9 · 2 weeks left',
        tone: 'mid',
        cta: 'Market',
        to: '/play/market?tab=trades',
        feature: 'central.trade_proposals',
      },
    ]);
    const one = makeTradeProposals({
      count: 1,
      window: { state: 'open', deadlineWeek: 9, closesThisWeek: false, weeksLeft: 1 },
    });
    expect(buildDecisionRows({ ...none, tradeProposals: one })[0]).toMatchObject({
      title: '1 trade offer waiting',
      detail: 'Deadline: end of week 9 · 1 week left',
    });
    const open = makeTradeProposals({
      window: { state: 'open', deadlineWeek: 9, closesThisWeek: false, weeksLeft: null },
    });
    expect(buildDecisionRows({ ...none, tradeProposals: open })[0]).toMatchObject({
      detail: 'Deadline: end of week 9',
    });
  });

  it('builds the renewals row with and without the best leaving player', () => {
    expect(buildDecisionRows({ ...none, renewals: makeRenewalsBlock() })).toEqual([
      {
        id: 'renewals',
        title: '3 players to renew',
        detail: 'Marcus Bell is the best leaving',
        tone: 'mid',
        cta: 'Renewals',
        to: '/play/renewals',
        feature: 'central.renewals',
      },
    ]);
    const one = makeRenewalsBlock({ leaving: 1, topLeaving: null });
    expect(buildDecisionRows({ ...none, renewals: one })[0]).toMatchObject({
      title: '1 player to renew',
      detail: 'They go to free agency if not renewed',
    });
  });

  it('builds the job row at pressure and at the hot seat', () => {
    const deltas = { owner: 2, fans: -1, lockerRoom: 0 };
    const pressure = makeJobStanding({ status: 'pressure', deltas });
    expect(buildDecisionRows({ ...none, job: pressure })).toEqual([
      {
        id: 'job',
        title: 'Job: Under pressure',
        detail: 'Owner +2, fans -1, locker room 0 since the last game',
        tone: 'mid',
        cta: 'Job',
        to: '/play/job',
        feature: 'central.job',
      },
    ]);
    const hot = makeJobStanding({ status: 'hot_seat', deltas });
    expect(buildDecisionRows({ ...none, job: hot })[0]).toMatchObject({
      title: 'Job: Hot seat',
      tone: 'bad',
    });
  });
});

describe('buildDecisionRows, cleared states', () => {
  it('builds no row for a state that is not pending', () => {
    expect(buildDecisionRows({ ...none, press: makeAnsweredPressView() })).toEqual([]);
    expect(buildDecisionRows({ ...none, draft: makeDraftBlock({ state: 'complete' }) })).toEqual(
      []
    );
    expect(
      buildDecisionRows({ ...none, tradeProposals: makeTradeProposals({ count: 0 }) })
    ).toEqual([]);
    expect(buildDecisionRows({ ...none, renewals: makeRenewalsBlock({ leaving: 0 }) })).toEqual([]);
    expect(buildDecisionRows({ ...none, job: makeJobStanding({ status: 'stable' }) })).toEqual([]);
    expect(buildDecisionRows(none)).toEqual([]);
  });
});

describe('buildDecisionRows, everything pending', () => {
  it('keeps the order press, draft, roster cut, trades, renewals, job', () => {
    const all = {
      press: makePressView(),
      draft: onClock,
      tradeProposals: makeTradeProposals(),
      renewals: makeRenewalsBlock(),
      job: makeJobStanding({ status: 'pressure' }),
    };
    expect(buildDecisionRows(all).map((row) => row.id)).toEqual([
      'press',
      'draft',
      'trades',
      'renewals',
      'job',
    ]);
    expect(buildDecisionRows({ ...all, draft: overLimit }).map((row) => row.id)).toEqual([
      'press',
      'rosterCut',
      'trades',
      'renewals',
      'job',
    ]);
  });
});
