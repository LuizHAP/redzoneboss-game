import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import { TradeProposalsBlock } from './tradeProposalsBlock';

vi.mock('@/lib/analytics/trackEvent', () => ({ trackEvent: vi.fn() }));

const trades = {
  count: 2,
  window: { state: 'open' as const, deadlineWeek: 9, closesThisWeek: false, weeksLeft: 4 },
  proposals: [
    {
      proposalId: 'a',
      teamName: 'Atlanta Falcons',
      receive: { name: 'Kyle Pitts', position: 'TE', overall: 91 },
      give: { name: 'Jacob Parrish', position: 'CB', overall: 90 },
      expiresAfterWeek: 7,
    },
    {
      proposalId: 'b',
      teamName: 'New Orleans Saints',
      receive: { name: 'Donte Jackson', position: 'CB', overall: 77 },
      give: { name: 'Bucky Irving', position: 'RB', overall: 82 },
      expiresAfterWeek: 6,
    },
  ],
};

describe('the Central trade offers block', () => {
  it('lists the waiting offers and links to the Trades tab', () => {
    render(<TradeProposalsBlock trades={trades} />);

    expect(screen.getByText('2 waiting')).toBeInTheDocument();
    expect(screen.getByText(/Kyle Pitts · TE · 91/)).toBeInTheDocument();
    expect(screen.getByText(/Bucky Irving · RB · 82/)).toBeInTheDocument();
    expect(screen.getByText('Expires after week 7')).toBeInTheDocument();
    expect(screen.getByText(/end of week 9 · 4 weeks left/)).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /Open trades/ })).toHaveAttribute(
      'href',
      '/play/market?tab=trades'
    );
  });
});
