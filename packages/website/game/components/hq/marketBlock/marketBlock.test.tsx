import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { MarketBlock } from './marketBlock';

const trackEvent = vi.fn();
vi.mock('@/lib/analytics/trackEvent', () => ({
  trackEvent: (...args: unknown[]) => trackEvent(...args),
}));

const roster = { salaryCap: 301_100_000, salaryFloor: 253_050_000 };

beforeEach(() => {
  trackEvent.mockClear();
});

describe('the Central market block', () => {
  it('shows the cap space, the payroll against the cap and the free agents', () => {
    render(
      <MarketBlock
        market={{ window: 'open', space: 24_300_000, freeAgentCount: 214 }}
        roster={roster}
      />
    );

    expect(screen.getByText('$24.30M')).toBeInTheDocument();
    expect(screen.getByText('of the $301.10M cap')).toBeInTheDocument();
    expect(screen.getByText('214')).toBeInTheDocument();
    expect(screen.getByText('open to offers now')).toBeInTheDocument();
    expect(screen.getByText('Free agency open')).toBeInTheDocument();
    expect(screen.getByText('Payroll $276.80M · floor $253.05M')).toBeInTheDocument();
  });

  it('says the window is closed and when the pool opens', () => {
    render(
      <MarketBlock
        market={{ window: 'closed', space: 5_000_000, freeAgentCount: 3 }}
        roster={roster}
      />
    );

    expect(screen.getByText('Window closed')).toBeInTheDocument();
    expect(screen.getByText('opens when the season ends')).toBeInTheDocument();
  });

  it('writes a payroll over the cap as a negative space', () => {
    render(
      <MarketBlock
        market={{ window: 'open', space: -1_900_000, freeAgentCount: 0 }}
        roster={roster}
      />
    );

    expect(screen.getByText('-$1.90M')).toBeInTheDocument();
  });

  it('links to the market page and counts the follow', async () => {
    render(
      <MarketBlock
        market={{ window: 'open', space: 1_000_000, freeAgentCount: 1 }}
        roster={roster}
      />
    );

    const link = screen.getByRole('link', { name: /Open market/ });
    expect(link).toHaveAttribute('href', '/play/market');
    link.addEventListener('click', (event) => event.preventDefault());
    await userEvent.click(link);
    expect(trackEvent).toHaveBeenCalledWith('feature_used', { feature: 'central.market' });
  });
});
