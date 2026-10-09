import { render, screen, within } from '@testing-library/react';
import { describe, it, expect, vi } from 'vitest';

import { RosterPulse } from './rosterPulse';

import { makeHubSnapshot } from '@/__tests__/mocks/hubSnapshot';

vi.mock('@tanstack/react-router', () => ({
  Link: ({ children, to }: { children: React.ReactNode; to: string }) => (
    <a href={to}>{children}</a>
  ),
}));

describe('RosterPulse', () => {
  const { roster } = makeHubSnapshot();

  it('shows the count, the average and the payroll against the cap', () => {
    render(<RosterPulse roster={roster} />);

    expect(screen.getByText('Team OVR').nextSibling).toHaveTextContent('68');
    expect(screen.getByText('Players').nextSibling).toHaveTextContent('56');
    expect(screen.getByText('$646.6M')).toBeInTheDocument();
    expect(screen.getByText('/ $255.4M cap')).toBeInTheDocument();
  });

  it('shows the cap space left under the cap', () => {
    render(<RosterPulse roster={{ ...roster, payroll: 238_600_000 }} />);

    expect(screen.getByText('$16.8M cap space')).toBeInTheDocument();
  });

  it('says how far the payroll is over the cap', () => {
    render(<RosterPulse roster={roster} />);

    expect(screen.getByText('$391.2M over the cap')).toBeInTheDocument();
  });

  it('lists the top three with position, number, name and overall', () => {
    render(<RosterPulse roster={roster} />);

    const rows = screen.getAllByRole('listitem');
    expect(rows).toHaveLength(3);
    expect(within(rows[0]!).getByText('QB')).toBeInTheDocument();
    expect(within(rows[0]!).getByText('#10')).toBeInTheDocument();
    expect(within(rows[0]!).getByText('M. Hill')).toBeInTheDocument();
    expect(within(rows[0]!).getByText('88')).toBeInTheDocument();
  });

  it('links to the roster', () => {
    render(<RosterPulse roster={roster} />);

    expect(screen.getByRole('link', { name: 'Roster' })).toHaveAttribute('href', '/roster');
  });
});
