import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import { DecisionRow } from './decisionRow';

import type { LinkDecisionRow } from '@game/lib/career/decisionRows/types';

const trackEvent = vi.fn();
vi.mock('@/lib/analytics/trackEvent', () => ({
  trackEvent: (...args: unknown[]) => trackEvent(...args),
}));

const row: LinkDecisionRow = {
  id: 'trades',
  title: '2 trade offers waiting',
  detail: 'Deadline: end of week 7',
  tone: 'mid',
  cta: 'Market',
  to: '/play/market?tab=trades',
  feature: 'central.trade_proposals',
};

describe('a decisions strip link row', () => {
  it('shows the title, the detail and a link to its tab', () => {
    render(
      <ul>
        <DecisionRow row={row} />
      </ul>
    );

    expect(screen.getByText('2 trade offers waiting')).toBeInTheDocument();
    expect(screen.getByText(/Deadline: end of week 7/)).toBeInTheDocument();
    const link = screen.getByRole('link', { name: /Market/ });
    expect(link).toHaveAttribute('href', '/play/market?tab=trades');
    expect(link).toHaveClass('min-h-11');
  });

  it('counts the click with the feature of its row', () => {
    render(
      <ul>
        <DecisionRow row={row} />
      </ul>
    );

    fireEvent.click(screen.getByRole('link', { name: /Market/ }));

    expect(trackEvent).toHaveBeenCalledWith('feature_used', {
      feature: 'central.trade_proposals',
    });
  });
});
