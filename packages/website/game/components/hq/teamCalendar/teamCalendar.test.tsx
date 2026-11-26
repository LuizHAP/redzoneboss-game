import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, it, expect } from 'vitest';

import { TeamCalendar } from './teamCalendar';

import { makeHubGame, makeHubSnapshot } from '@game/__tests__/mocks/hubSnapshot';

describe('TeamCalendar', () => {
  const { upcoming, results } = makeHubSnapshot();

  it('lists the next games with week, home or away, opponent and date', () => {
    render(<TeamCalendar upcoming={upcoming} results={results} teamId="team-gb" />);

    const rows = within(screen.getByRole('tabpanel')).getAllByRole('listitem');
    expect(rows).toHaveLength(5);
    expect(within(rows[1]!).getByText('Wk 8')).toBeInTheDocument();
    expect(within(rows[1]!).getByText('@')).toBeInTheDocument();
    expect(within(rows[1]!).getByText('Bears')).toBeInTheDocument();
    expect(within(rows[1]!).getByText('Mon Oct 19 · 1:00 PM')).toBeInTheDocument();
  });

  it('prints the kickoff date as is, whatever the time zone', () => {
    render(
      <TeamCalendar
        upcoming={[
          { ...makeHubGame(8, 'GB', 'CHI'), kickoff: { date: '2026-10-18', time: '8:20 PM' } },
        ]}
        results={[]}
        teamId="team-gb"
      />
    );

    expect(screen.getByText('Sun Oct 18 · 8:20 PM')).toBeInTheDocument();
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

  it('is a region named Your season with Upcoming first and Results, and no link out', () => {
    render(<TeamCalendar upcoming={upcoming} results={results} teamId="team-gb" />);

    const card = screen.getByRole('region', { name: 'Your season' });
    const tabs = within(card).getAllByRole('tab');
    expect(tabs.map((tab) => tab.textContent)).toEqual(['Upcoming', 'Results']);
    expect(tabs[0]).toHaveAttribute('aria-selected', 'true');
    expect(screen.queryByRole('link', { name: 'Full schedule' })).not.toBeInTheDocument();
    expect(screen.queryByRole('link')).not.toBeInTheDocument();
  });
});
