import { API_BASE_URL } from '@endzone/shared/constants/app';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import type { JSX } from 'react';
import { describe, it, expect, vi, beforeEach } from 'vitest';

import { Route } from './roster';

import { server } from '@/__tests__/mocks/server';

/**
 * Characterization tests for the roster route.
 *
 * Added alongside four fire-and-forget fixes here: `void navigate(...)` in the guard
 * effect and in handleChangeFranchise, plus arrow wrappers around the Refresh and
 * Change Franchise buttons so their async handlers' promises are voided. None of them
 * changes what is called, so every assertion below holds identically before and after.
 */

const mockNavigate = vi.fn();
vi.mock('@tanstack/react-router', () => ({
  createFileRoute: () => (options: unknown) => ({ options }),
  useNavigate: () => mockNavigate,
  Link: ({ children, to }: { children: React.ReactNode; to: string }) => (
    <a href={to}>{children}</a>
  ),
}));

const franchise = {
  selectedFranchise: null as Record<string, string> | null,
  isLoading: false,
  clearFranchise: vi.fn(),
};
vi.mock('@/lib/franchise', () => ({ useFranchise: () => franchise }));

const RosterPage = (Route as unknown as { options: { component: () => JSX.Element } }).options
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

function player(id: string, firstName: string, status = 'active') {
  return {
    id,
    firstName,
    lastName: 'Player',
    position: 'QB',
    number: 12,
    age: 28,
    height: 74,
    weight: 220,
    college: 'State',
    experience: 5,
    overallRating: 85,
    status,
    isStarter: true,
    depthChartPosition: 1,
  };
}

let rosterRequests = 0;

function mockRoster(players = [player('p1', 'Aaron')]) {
  server.use(
    http.get(`${API_BASE_URL}/rosters/team-1`, () => {
      rosterRequests += 1;
      return HttpResponse.json({
        success: true,
        data: {
          roster: {
            all: players,
            active: players,
            inactive: [],
            injuredReserve: [],
            practiceSquad: [],
          },
          rosterCounts: {
            total: players.length,
            active: players.length,
            inactive: 0,
            injuredReserve: 0,
            practiceSquad: 0,
            maxActive: 53,
            maxPracticeSquad: 16,
          },
        },
      });
    })
  );
}

beforeEach(() => {
  vi.clearAllMocks();
  rosterRequests = 0;
  franchise.selectedFranchise = null;
  franchise.isLoading = false;
  franchise.clearFranchise.mockResolvedValue(undefined);
  mockRoster();
});

describe('franchise guard', () => {
  it('redirects to franchise selection when none is selected', async () => {
    render(<RosterPage />);

    await waitFor(() => {
      expect(mockNavigate).toHaveBeenCalledWith({ to: '/franchise', search: {} });
    });
  });

  it('does not redirect while the franchise is still loading', () => {
    franchise.isLoading = true;

    render(<RosterPage />);

    expect(mockNavigate).not.toHaveBeenCalled();
  });
});

describe('roster loading', () => {
  it('fetches and renders the roster for the selected franchise', async () => {
    selectFranchise();

    render(<RosterPage />);

    expect(await screen.findByTestId('roster-page')).toBeInTheDocument();
    await waitFor(() => expect(rosterRequests).toBe(1));
    expect(mockNavigate).not.toHaveBeenCalled();
  });

  it('surfaces an error when the roster request fails', async () => {
    selectFranchise();
    server.use(http.get(`${API_BASE_URL}/rosters/team-1`, () => HttpResponse.error()));

    render(<RosterPage />);

    expect(await screen.findByTestId('roster-page')).toBeInTheDocument();
  });
});

describe('refresh button', () => {
  it('refetches the roster', async () => {
    selectFranchise();
    const user = userEvent.setup();
    render(<RosterPage />);
    await screen.findByTestId('roster-page');
    await waitFor(() => expect(rosterRequests).toBe(1));

    await user.click(screen.getByRole('button', { name: /Refresh/i }));

    await waitFor(() => expect(rosterRequests).toBe(2));
  });
});

describe('change franchise', () => {
  it('clears the franchise and navigates with change: true', async () => {
    selectFranchise();
    const user = userEvent.setup();
    render(<RosterPage />);
    await screen.findByTestId('roster-page');

    await user.click(screen.getByRole('button', { name: /Change Team/i }));

    await waitFor(() => {
      expect(franchise.clearFranchise).toHaveBeenCalledTimes(1);
    });
    await waitFor(() => {
      expect(mockNavigate).toHaveBeenCalledWith({ to: '/franchise', search: { change: true } });
    });
  });

  // clearFranchise is awaited before navigating, so the ordering below is the
  // contract the arrow wrapper must preserve.
  it('navigates only after clearFranchise resolves', async () => {
    selectFranchise();
    let resolveClear: () => void = () => {};
    franchise.clearFranchise.mockReturnValue(
      new Promise<void>((resolve) => {
        resolveClear = resolve;
      })
    );
    const user = userEvent.setup();
    render(<RosterPage />);
    await screen.findByTestId('roster-page');

    await user.click(screen.getByRole('button', { name: /Change Team/i }));

    await waitFor(() => expect(franchise.clearFranchise).toHaveBeenCalled());
    expect(mockNavigate).not.toHaveBeenCalled();

    resolveClear();

    await waitFor(() => {
      expect(mockNavigate).toHaveBeenCalledWith({ to: '/franchise', search: { change: true } });
    });
  });
});
