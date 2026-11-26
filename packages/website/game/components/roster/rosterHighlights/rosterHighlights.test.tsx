import { render, screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { RosterHighlights } from './rosterHighlights';

import { makeHubSnapshot } from '@game/__tests__/mocks/hubSnapshot';

describe('the roster highlights', () => {
  it('shows the team rating, the player count and the top players by overall', () => {
    render(<RosterHighlights roster={makeHubSnapshot().roster} />);

    expect(screen.getByRole('heading', { name: 'Team OVR and top players' })).toBeInTheDocument();
    expect(screen.getByText('Team OVR')).toBeInTheDocument();
    expect(screen.getByText('68')).toBeInTheDocument();
    expect(screen.getByText('Players')).toBeInTheDocument();
    expect(screen.getByText('56')).toBeInTheDocument();
    const rows = screen.getAllByRole('listitem');
    expect(rows).toHaveLength(3);
    expect(within(rows[0]!).getByText('QB')).toBeInTheDocument();
    expect(within(rows[0]!).getByText('#10')).toBeInTheDocument();
    expect(within(rows[0]!).getByText('M. Hill')).toBeInTheDocument();
    expect(within(rows[0]!).getByText('88')).toBeInTheDocument();
    expect(within(rows[2]!).getByText('K. Mensah')).toBeInTheDocument();
  });

  it('has no link and no payroll bar of its own', () => {
    render(<RosterHighlights roster={makeHubSnapshot().roster} />);

    expect(screen.queryByRole('link')).not.toBeInTheDocument();
    expect(screen.queryByText(/cap space/)).not.toBeInTheDocument();
  });
});
