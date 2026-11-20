import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import { RenewalsBlock } from './renewalsBlock';

vi.mock('@/lib/analytics/trackEvent', () => ({ trackEvent: vi.fn() }));

const renewals = {
  window: 'open' as const,
  total: 5,
  renewed: 1,
  space: 27_380_000,
  leaving: 4,
  leavingPlayers: [],
  topLeaving: {
    name: 'Marcus Bell',
    position: 'CB',
    overall: 74,
    askSalary: 3_400_000,
    askYears: 3,
  },
};

describe('the Central renewals block', () => {
  it('shows what is renewed, the next season cap space and who is leaving', () => {
    render(<RenewalsBlock renewals={renewals} year={2027} />);

    expect(screen.getByText('1 of 5')).toBeInTheDocument();
    expect(screen.getByText('$27.38M')).toBeInTheDocument();
    expect(screen.getByText('4 to renew')).toBeInTheDocument();
    expect(screen.getByText(/Marcus Bell · CB · 74/)).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /Open renewals/ })).toHaveAttribute(
      'href',
      '/play/renewals'
    );
  });

  it('says all are renewed when nobody is left', () => {
    render(
      <RenewalsBlock
        renewals={{ ...renewals, renewed: 5, leaving: 0, topLeaving: null }}
        year={2027}
      />
    );

    expect(screen.getByText('All renewed')).toBeInTheDocument();
    expect(screen.queryByText('Best player leaving')).not.toBeInTheDocument();
  });
});
