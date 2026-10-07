import { API_BASE_URL } from '@endzone/shared/constants/app';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';

import { Route } from './dashboard';

import { server } from '@/__tests__/mocks/server';

/**
 * Characterization tests for the dashboard route.
 *
 * Added alongside eleven fire-and-forget fixes here: `void navigate(...)` in the guard
 * effect and in every navigation handler, plus arrow wrappers around onResetSeason,
 * onStartSeason and the two Development Tools buttons. None of them changes what is
 * called, so every assertion below holds identically before and after.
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

const DashboardPage = (Route as unknown as { options: { component: () => JSX.Element } }).options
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

let resetCalls = 0;

function mockDashboardApis() {
  server.use(
    http.get(`${API_BASE_URL}/franchises/team-1/roster`, () =>
      HttpResponse.json({ success: true, data: { roster: [] } })
    ),
    http.get(`${API_BASE_URL}/franchises/team-1`, () =>
      HttpResponse.json({ success: true, data: { id: 'team-1', name: 'Packers' } })
    ),
    http.get(`${API_BASE_URL}/schedule/season/current`, () =>
      HttpResponse.json({ success: true, data: { season: null } })
    ),
    http.get(`${API_BASE_URL}/rosters/team-1/salary-cap`, () =>
      HttpResponse.json({ success: true, data: { salaryCap: { teamCap: 300_000_000 } } })
    ),
    http.post(`${API_BASE_URL}/schedule/reset-season`, () => {
      resetCalls += 1;
      return HttpResponse.json({ success: true });
    })
  );
}

beforeEach(() => {
  vi.clearAllMocks();
  resetCalls = 0;
  franchise.selectedFranchise = null;
  franchise.isLoading = false;
  franchise.clearFranchise.mockResolvedValue(undefined);
  mockDashboardApis();
  // handleResetSeason gates on confirm() and reports via alert(); jsdom implements
  // neither. window.location.reload is stubbed so a confirmed reset cannot navigate
  // the test environment.
  vi.stubGlobal(
    'confirm',
    vi.fn(() => true)
  );
  vi.stubGlobal('alert', vi.fn());
  Object.defineProperty(window, 'location', {
    configurable: true,
    value: { ...window.location, reload: vi.fn() },
  });
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('franchise guard', () => {
  it('redirects to franchise selection when none is selected', async () => {
    render(<DashboardPage />);

    await waitFor(() => {
      expect(mockNavigate).toHaveBeenCalledWith({ to: '/franchise', search: {} });
    });
  });

  it('does not redirect while the franchise is still loading', () => {
    franchise.isLoading = true;

    render(<DashboardPage />);

    expect(mockNavigate).not.toHaveBeenCalled();
  });

  it('renders the dashboard once a franchise is selected', async () => {
    selectFranchise();

    render(<DashboardPage />);

    expect(await screen.findByTestId('dashboard-page')).toBeInTheDocument();
    expect(mockNavigate).not.toHaveBeenCalled();
  });
});

describe('salary cap card', () => {
  it('shows the cap the league rules set, as the server reports it', async () => {
    selectFranchise();

    render(<DashboardPage />);

    expect(await screen.findByText('Cap: $300.0M')).toBeInTheDocument();
  });
});

describe('navigation actions', () => {
  // QuickActions buttons carry a description alongside the label, so their accessible
  // name is not the label alone — address them by testid.
  it.each([
    { action: 'roster', target: { to: '/roster' } },
    { action: 'schedule', target: { to: '/schedule' } },
    { action: 'standings', target: { to: '/standings' } },
  ])('navigates via the $action action', async ({ action, target }) => {
    selectFranchise();
    const user = userEvent.setup();
    render(<DashboardPage />);
    await screen.findByTestId('dashboard-page');

    await user.click(await screen.findByTestId(`action-${action}`));

    expect(mockNavigate).toHaveBeenCalledWith(target);
  });
});

describe('development tools', () => {
  it('clears the franchise and navigates with change: true', async () => {
    selectFranchise();
    const user = userEvent.setup();
    render(<DashboardPage />);
    await screen.findByTestId('dashboard-page');

    await user.click(screen.getByRole('button', { name: /Change Team/i }));

    await waitFor(() => expect(franchise.clearFranchise).toHaveBeenCalledTimes(1));
    await waitFor(() => {
      expect(mockNavigate).toHaveBeenCalledWith({ to: '/franchise', search: { change: true } });
    });
  });

  it('posts the season reset once confirmed', async () => {
    selectFranchise();
    const user = userEvent.setup();
    render(<DashboardPage />);
    await screen.findByTestId('dashboard-page');

    await user.click(screen.getByRole('button', { name: /Reset Season/i }));

    await waitFor(() => expect(resetCalls).toBe(1));
  });

  it('does nothing when the reset is not confirmed', async () => {
    vi.stubGlobal(
      'confirm',
      vi.fn(() => false)
    );
    selectFranchise();
    const user = userEvent.setup();
    render(<DashboardPage />);
    await screen.findByTestId('dashboard-page');

    await user.click(screen.getByRole('button', { name: /Reset Season/i }));

    expect(resetCalls).toBe(0);
  });
});
