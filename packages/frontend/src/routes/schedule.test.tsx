import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { JSX } from 'react';
import { describe, it, expect, vi, beforeEach } from 'vitest';

import { Route } from './schedule';

/**
 * Characterization tests for the schedule route.
 *
 * Added alongside two fire-and-forget fixes here: `void navigate({ to: '/franchise' })`
 * in the guard effect, and wrapping the Dashboard button's onClick so the navigate
 * promise is voided. Neither changes what is called, so every assertion below holds
 * identically before and after.
 */

const mockNavigate = vi.fn();
vi.mock('@tanstack/react-router', () => ({
  createFileRoute: () => (options: unknown) => ({ options }),
  useNavigate: () => mockNavigate,
}));

// The two tab panels each do their own data fetching; they are covered by their own
// suites and only get in the way here.
vi.mock('@/components/schedule/scheduleView', () => ({
  ScheduleView: () => <div data-testid="schedule-view" />,
}));
vi.mock('@/components/schedule/playoffBracket', () => ({
  PlayoffBracket: () => <div data-testid="playoff-bracket" />,
}));

const franchise = {
  selectedFranchise: null as Record<string, string> | null,
  isLoading: false,
};
vi.mock('@/lib/franchise', () => ({ useFranchise: () => franchise }));

const SchedulePage = (Route as unknown as { options: { component: () => JSX.Element } }).options
  .component;

function selectFranchise() {
  franchise.selectedFranchise = {
    id: 'team-1',
    name: 'Packers',
    city: 'Green Bay',
    abbreviation: 'GB',
    conference: 'NFC',
    division: 'North',
    primaryColor: '#203731',
    secondaryColor: '#FFB612',
  };
}

beforeEach(() => {
  vi.clearAllMocks();
  franchise.selectedFranchise = null;
  franchise.isLoading = false;
});

describe('franchise guard', () => {
  it('redirects to franchise selection when none is selected', async () => {
    render(<SchedulePage />);

    await waitFor(() => {
      expect(mockNavigate).toHaveBeenCalledWith({ to: '/franchise', search: {} });
    });
  });

  it('does not redirect while the franchise is still loading', () => {
    franchise.isLoading = true;

    render(<SchedulePage />);

    expect(mockNavigate).not.toHaveBeenCalled();
  });

  it('renders the page and does not redirect once a franchise is selected', () => {
    selectFranchise();

    render(<SchedulePage />);

    expect(screen.getByTestId('schedule-page')).toBeInTheDocument();
    expect(mockNavigate).not.toHaveBeenCalled();
  });
});

describe('header', () => {
  it('shows the season title and the selected team', () => {
    selectFranchise();

    render(<SchedulePage />);

    expect(screen.getByRole('heading', { name: /Season Schedule/i })).toBeInTheDocument();
    expect(screen.getByText(/Green Bay Packers/)).toBeInTheDocument();
    expect(screen.getByText(/NFC North/)).toBeInTheDocument();
  });

  it('navigates to the dashboard when the Dashboard button is clicked', async () => {
    selectFranchise();
    const user = userEvent.setup();
    render(<SchedulePage />);

    await user.click(screen.getByRole('button', { name: /Dashboard/i }));

    expect(mockNavigate).toHaveBeenCalledWith({ to: '/dashboard' });
  });
});

describe('tabs', () => {
  it('shows the regular season view first', () => {
    selectFranchise();

    render(<SchedulePage />);

    expect(screen.getByTestId('schedule-view')).toBeInTheDocument();
  });

  it('switches to the playoff bracket', async () => {
    selectFranchise();
    const user = userEvent.setup();
    render(<SchedulePage />);

    await user.click(screen.getByRole('tab', { name: /Playoffs/i }));

    expect(await screen.findByTestId('playoff-bracket')).toBeInTheDocument();
  });
});
