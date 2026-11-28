import { fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { AgendaLinkRow } from './agendaLinkRow';

import { makeLinkItem } from '@game/__tests__/mocks/agenda';
import type { AgendaLinkItem } from '@game/server/data/hub/agenda/types';

const trackEvent = vi.fn();
vi.mock('@/lib/analytics/trackEvent', () => ({
  trackEvent: (...args: unknown[]) => trackEvent(...args),
}));

function renderRow(item: AgendaLinkItem) {
  return render(
    <ul>
      <AgendaLinkRow item={item} position={2} itemCount={4} />
    </ul>
  );
}

const gameItem = makeLinkItem({
  type: 'game',
  title: 'Week 7 game',
  reason: 'Saints, 1:00 PM',
  tone: 'urgent',
  cta: 'Play',
  to: '/play/game/game-7',
  feature: null,
});

beforeEach(() => {
  trackEvent.mockClear();
});

describe('an agenda link row', () => {
  it('links its screen with the action as label and a 44 px target', () => {
    renderRow(makeLinkItem());

    expect(screen.getByText('2 trade offers waiting')).toBeInTheDocument();
    expect(screen.getByText('Deadline: end of week 9 · 2 weeks left')).toBeInTheDocument();
    const link = screen.getByRole('link', { name: 'Market' });
    expect(link).toHaveAttribute('href', '/play/market?tab=trades');
    expect(link).toHaveClass('min-h-11');
  });

  it("counts the click with the item's feature", () => {
    renderRow(makeLinkItem());

    fireEvent.click(screen.getByRole('link', { name: 'Market' }));

    expect(trackEvent).toHaveBeenCalledWith('feature_used', {
      feature: 'central.trade_proposals',
    });
  });

  it('sends no feature for an item without one', () => {
    renderRow(gameItem);

    fireEvent.click(screen.getByRole('link', { name: 'Play' }));

    expect(trackEvent).not.toHaveBeenCalledWith('feature_used', expect.anything());
  });
});

describe('an agenda link row, the opened event', () => {
  it('sends agenda_item_opened, then the feature, for a trade row', () => {
    renderRow(makeLinkItem());

    fireEvent.click(screen.getByRole('link', { name: 'Market' }));

    expect(trackEvent.mock.calls).toEqual([
      ['agenda_item_opened', { item: 'trades', position: 2, item_count: 4 }],
      ['feature_used', { feature: 'central.trade_proposals' }],
    ]);
  });

  it('sends only agenda_item_opened for the game row', () => {
    renderRow(gameItem);

    fireEvent.click(screen.getByRole('link', { name: 'Play' }));

    expect(trackEvent.mock.calls).toEqual([
      ['agenda_item_opened', { item: 'game', position: 2, item_count: 4 }],
    ]);
  });
});
