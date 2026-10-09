import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, it, expect, vi } from 'vitest';

import { TeamCalendar } from './teamCalendar';

import { makeHubGame, makeHubSnapshot } from '@/__tests__/mocks/hubSnapshot';

vi.mock('@tanstack/react-router', () => ({
  Link: ({ children, to }: { children: React.ReactNode; to: string }) => (
    <a href={to}>{children}</a>
  ),
}));

describe('TeamCalendar', () => {
  const { upcoming, results } = makeHubSnapshot();

  it('lists the next games with week, home or away, opponent and date', () => {
    render(<TeamCalendar upcoming={upcoming} results={results} teamId="team-gb" />);

    const rows = within(screen.getByRole('tabpanel')).getAllByRole('listitem');
    expect(rows).toHaveLength(5);
    expect(within(rows[1]!).getByText('Wk 8')).toBeInTheDocument();
    expect(within(rows[1]!).getByText('@')).toBeInTheDocument();
    expect(within(rows[1]!).getByText('Bears')).toBeInTheDocument();
    expect(within(rows[1]!).getByText('Mon Oct 19')).toBeInTheDocument();
  });

  it('prints the stored date as is, whatever the time zone', () => {
    render(
      <TeamCalendar
        upcoming={[{ ...makeHubGame(8, 'GB', 'CHI'), scheduledDate: '2026-10-18' }]}
        results={[]}
        teamId="team-gb"
      />
    );

    expect(screen.getByText('Sun Oct 18')).toBeInTheDocument();
  });

  it('shows the results in the second tab', async () => {
    const user = userEvent.setup();
    render(<TeamCalendar upcoming={upcoming} results={results} teamId="team-gb" />);

    await user.click(screen.getByRole('tab', { name: 'Results' }));

    const rows = within(screen.getByRole('tabpanel')).getAllByRole('listitem');
    expect(rows).toHaveLength(5);
    expect(within(rows[0]!).getByText('Wk 6')).toBeInTheDocument();
  });

  it('says so when no games are left, and when none were played', async () => {
    const user = userEvent.setup();
    render(<TeamCalendar upcoming={[]} results={[]} teamId="team-gb" />);

    expect(screen.getByText('No games left on your schedule.')).toBeInTheDocument();
    await user.click(screen.getByRole('tab', { name: 'Results' }));
    expect(screen.getByText('No games played yet')).toBeInTheDocument();
  });

  it('links to the schedule', () => {
    render(<TeamCalendar upcoming={upcoming} results={results} teamId="team-gb" />);

    expect(screen.getByRole('link', { name: 'Full schedule' })).toHaveAttribute(
      'href',
      '/schedule'
    );
  });
});
