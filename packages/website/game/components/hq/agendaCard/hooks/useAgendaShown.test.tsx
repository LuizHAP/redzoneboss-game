import { renderHook } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { useAgendaShown } from './useAgendaShown';

import { makeAgenda, makeLinkItem, makePressItem } from '@game/__tests__/mocks/agenda';
import { markShown } from '@game/hooks/useFreshCentral/shownReads';
import type { Agenda } from '@game/server/data/hub/agenda/types';

const trackEvent = vi.fn();
vi.mock('@/lib/analytics/trackEvent', () => ({
  trackEvent: (...args: unknown[]) => trackEvent(...args),
}));

const firstGame = makeLinkItem({
  type: 'first_game',
  title: 'Play your first game',
  feature: null,
});
const agenda = makeAgenda([firstGame, makePressItem(), makeLinkItem()], 3);

const shownCalls = () => trackEvent.mock.calls.filter(([name]) => name === 'agenda_shown');

function renderShown(props: { agenda: Agenda; week: number; readId: string }) {
  return renderHook((current) => useAgendaShown(current), { initialProps: props });
}

beforeEach(() => {
  trackEvent.mockClear();
});

describe('useAgendaShown', () => {
  it('sends one agenda_shown when the card shows', () => {
    renderShown({ agenda, week: 1, readId: crypto.randomUUID() });

    expect(shownCalls()).toEqual([
      [
        'agenda_shown',
        { item_count: 3, pending_count: 3, top_item: 'first_game', first_game: true, week: 1 },
      ],
    ]);
  });

  it('sends nothing more for the same week with other items', () => {
    const readId = crypto.randomUUID();
    const { rerender } = renderShown({ agenda, week: 7, readId });

    rerender({ agenda: makeAgenda([makeLinkItem()]), week: 7, readId });

    expect(shownCalls()).toHaveLength(1);
  });

  it('sends one more when the week advances', () => {
    const { rerender } = renderShown({ agenda, week: 7, readId: crypto.randomUUID() });

    rerender({ agenda: makeAgenda([]), week: 8, readId: crypto.randomUUID() });

    expect(shownCalls()).toEqual([
      ['agenda_shown', expect.objectContaining({ week: 7 })],
      [
        'agenda_shown',
        { item_count: 0, pending_count: 0, top_item: null, first_game: false, week: 8 },
      ],
    ]);
  });

  it('sends nothing for a Central brought back with a read already sent', () => {
    const readId = crypto.randomUUID();
    renderShown({ agenda, week: 7, readId }).unmount();

    renderShown({ agenda, week: 7, readId });

    expect(shownCalls()).toHaveLength(1);
  });

  it('sends for a read the Central marked shown before the card mounted', async () => {
    const readId = crypto.randomUUID();
    markShown(readId);
    await new Promise((resolve) => setTimeout(resolve, 0));

    renderShown({ agenda, week: 1, readId });

    expect(shownCalls()).toHaveLength(1);
  });

  it('sends once when the new read and the new week arrive in separate renders', async () => {
    const first = crypto.randomUUID();
    const next = crypto.randomUUID();
    const { rerender } = renderShown({ agenda, week: 7, readId: first });

    rerender({ agenda, week: 7, readId: next });
    await new Promise((resolve) => setTimeout(resolve, 0));
    rerender({ agenda, week: 8, readId: next });

    expect(shownCalls().map(([, properties]) => (properties as { week: number }).week)).toEqual([
      7, 8,
    ]);
  });

  it('sends nothing for a new read of the same week while the card stays', () => {
    const { rerender } = renderShown({ agenda, week: 7, readId: crypto.randomUUID() });

    rerender({ agenda, week: 7, readId: crypto.randomUUID() });

    expect(shownCalls()).toHaveLength(1);
  });

  it('sends one again on a new visit', () => {
    renderShown({ agenda, week: 7, readId: crypto.randomUUID() }).unmount();

    renderShown({ agenda, week: 7, readId: crypto.randomUUID() });

    expect(shownCalls()).toHaveLength(2);
  });
});
