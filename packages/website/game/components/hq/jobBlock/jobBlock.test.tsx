import { fireEvent, render, screen, within } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { JobBlock } from './jobBlock';

import { makeJobFactor, makeJobStanding } from '@game/__tests__/mocks/jobStanding';
import { gamePaths } from '@game/navigation/gamePaths';

const trackEvent = vi.fn();
vi.mock('@/lib/analytics/trackEvent', () => ({
  trackEvent: (...args: unknown[]) => trackEvent(...args),
}));

beforeEach(() => {
  trackEvent.mockClear();
});

describe('the Central job block', () => {
  it('shows the three trust meters with the change of the last game', () => {
    render(<JobBlock job={makeJobStanding()} />);

    const owner = screen.getByRole('meter', { name: 'Owner' });
    expect(owner).toHaveAttribute('aria-valuenow', '73');
    expect(screen.getByRole('meter', { name: 'Fans' })).toHaveAttribute('aria-valuenow', '77');
    expect(screen.getByRole('meter', { name: 'Locker room' })).toHaveAttribute(
      'aria-valuenow',
      '65'
    );
    const deltaOf = (name: string) =>
      within(screen.getByRole('meter', { name }).parentElement!).getAllByText(/^[+-]?\d+$/)[0];
    expect(deltaOf('Owner')).toHaveTextContent('+3');
    expect(deltaOf('Fans')).toHaveTextContent('+4');
    expect(deltaOf('Locker room')).toHaveTextContent('0');
  });

  it.each([
    ['secure', 'Secure'],
    ['stable', 'Stable'],
    ['pressure', 'Under pressure'],
    ['hot_seat', 'Hot seat'],
  ] as const)('words the %s status', (status, label) => {
    render(<JobBlock job={makeJobStanding({ status })} />);

    expect(screen.getByText(label)).toBeInTheDocument();
  });

  it('shows the season goal, where the team stands and the wins against the expected', () => {
    render(
      <JobBlock job={makeJobStanding({ wins: 6, expectedWins: 4.34, goalPosition: 'ahead' })} />
    );

    expect(screen.getByText('Make the playoffs')).toBeInTheDocument();
    expect(screen.getByText('Ahead')).toBeInTheDocument();
    expect(screen.getByText('6 wins now · 4.3 expected')).toBeInTheDocument();
  });

  it('words each factor with its meter, opponent and week, three at most', () => {
    const extra = makeJobFactor({ week: 2, meter: 'lockerRoom', code: 'blowout_loss' });
    render(<JobBlock job={makeJobStanding({ factors: [...makeJobStanding().factors, extra] })} />);

    const rows = screen.getAllByRole('listitem');
    expect(rows).toHaveLength(3);
    expect(within(rows[0]!).getByText(/Fans: won at home against KC/)).toBeInTheDocument();
    expect(within(rows[0]!).getByText('+4')).toBeInTheDocument();
    expect(within(rows[0]!).getByText(/Week 8/)).toBeInTheDocument();
    expect(within(rows[2]!).getByText(/Owner: lost at LAR/)).toBeInTheDocument();
    expect(within(rows[2]!).getByText('-2')).toBeInTheDocument();
  });

  it('shows no factor list before the first game', () => {
    render(<JobBlock job={makeJobStanding({ factors: [] })} />);

    expect(screen.queryAllByRole('listitem')).toHaveLength(0);
  });

  it('sets the factor text in the body font', () => {
    render(<JobBlock job={makeJobStanding()} />);

    expect(screen.getByText(/Fans: won at home against KC/).className).not.toContain(
      'font-display'
    );
  });

  it('links to the job page and counts the link followed', () => {
    render(<JobBlock job={makeJobStanding()} />);

    const link = screen.getByRole('link', { name: /Job details/ });
    expect(link).toHaveAttribute('href', gamePaths.job);
    fireEvent.click(link);

    expect(trackEvent).toHaveBeenCalledWith('feature_used', { feature: 'central.job' });
  });

  it('counts the status as shown once, from the Central', () => {
    const { rerender } = render(<JobBlock job={makeJobStanding({ status: 'pressure' })} />);
    rerender(<JobBlock job={makeJobStanding({ status: 'pressure' })} />);

    const calls = trackEvent.mock.calls.filter(([name]) => name === 'job_status_viewed');
    expect(calls).toEqual([['job_status_viewed', { source: 'central', status: 'pressure' }]]);
    expect(trackEvent).not.toHaveBeenCalledWith('feature_used', { feature: 'job_security' });
  });
});
