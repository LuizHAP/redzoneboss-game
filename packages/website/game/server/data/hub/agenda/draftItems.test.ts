import { describe, expect, it } from 'vitest';

import { draftItem, rosterCutItem } from './draftItems';
import type { AgendaSource } from './types';

import { makeHubSnapshot } from '@game/__tests__/mocks/hubSnapshot';
import { makeDraftBlock } from '@game/__tests__/mocks/pendingDecisions';

function sourceWith(overrides: Partial<AgendaSource> = {}): AgendaSource {
  return { ...makeHubSnapshot(), firstGamePending: false, ...overrides };
}

const onClock = makeDraftBlock({
  state: 'on_clock',
  currentOverall: 5,
  currentSlot: { overall: 5, round: 1, pickInRound: 5 },
});

describe('the draft item', () => {
  it('is urgent on the clock, with the pick', () => {
    expect(draftItem(sourceWith({ draft: onClock }))).toEqual({
      kind: 'link',
      type: 'draft',
      title: 'Draft: you are on the clock',
      reason: 'Pick 1.05',
      tone: 'urgent',
      cta: 'Draft',
      to: '/play/draft',
      feature: 'central.draft',
    });
  });

  it('says week 1 waits on the clock with no slot to name', () => {
    expect(draftItem(sourceWith({ draft: { ...onClock, currentSlot: null } }))?.reason).toBe(
      'Week 1 waits for the draft'
    );
  });

  it('is normal up next and in progress, with the next pick', () => {
    expect(draftItem(sourceWith({ draft: makeDraftBlock() }))).toMatchObject({
      title: 'Draft: up next',
      reason: 'Your next pick: 1.14',
      tone: 'normal',
    });
    expect(draftItem(sourceWith({ draft: makeDraftBlock({ currentOverall: 9 }) }))).toMatchObject({
      title: 'Draft: in progress',
      reason: 'Your next pick: 1.14',
      tone: 'normal',
    });
    const noSlot = makeDraftBlock({ nextCoachSlot: null });
    expect(draftItem(sourceWith({ draft: noSlot }))?.reason).toBe('Week 1 starts after the draft');
  });

  it('is absent with no draft or a complete one', () => {
    expect(draftItem(sourceWith())).toBeNull();
    expect(draftItem(sourceWith({ draft: makeDraftBlock({ state: 'complete' }) }))).toBeNull();
  });
});

describe('the roster cut item', () => {
  it('links a roster over the limit to the roster', () => {
    const draft = makeDraftBlock({ state: 'complete', rosterOver: { active: 56, limit: 53 } });
    expect(rosterCutItem(sourceWith({ draft }))).toEqual({
      kind: 'link',
      type: 'roster_cut',
      title: 'Roster at 56',
      reason: 'Cut down to 53 before week 1',
      tone: 'normal',
      cta: 'Roster',
      to: '/play/roster',
      feature: 'central.roster_cut',
    });
  });

  it('is absent with no draft or a roster within the limit', () => {
    expect(rosterCutItem(sourceWith())).toBeNull();
    expect(rosterCutItem(sourceWith({ draft: makeDraftBlock({ state: 'complete' }) }))).toBeNull();
  });
});
