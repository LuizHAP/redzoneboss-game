import { API_BASE_URL } from '@endzone/shared/constants/app';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { describe, it, expect, vi, beforeEach } from 'vitest';

import { FranchiseScreen } from './franchiseScreen';

import { resetNavigation, router, setSearchParams } from '@game/__tests__/mocks/nextNavigation';
import { server } from '@game/__tests__/mocks/server';

/**
 * Characterization tests for the franchise selection route.
 *
 * Added alongside five fire-and-forget fixes here: `void navigate({ to: '/dashboard' })`
 * in the already-selected guard and after a successful selection, plus arrow wrappers
 * around the two team-card onClick handlers and the modal's onSelect. None of them
 * changes what is called, so every assertion below holds identically before and after.
 */

vi.mock('next/navigation', () => import('@game/__tests__/mocks/nextNavigation'));

const auth = {
  user: { id: 'user-1' } as { id: string } | null,
  isLoading: false,
  isConfigured: true,
};
const franchise = {
  selectFranchise: vi.fn(),
  hasSelectedFranchise: false,
  selectedFranchise: null as Record<string, string> | null,
  isLoading: false,
  isAuthenticated: true,
};
vi.mock('@game/lib/auth', () => ({ useAuth: () => auth }));
vi.mock('@game/lib/franchise', () => ({ useFranchise: () => franchise }));

const PACKERS = {
  id: 'team-1',
  name: 'Packers',
  city: 'Green Bay',
  abbreviation: 'GB',
  conference: 'NFC',
  division: 'North',
  primaryColor: '#203731',
  secondaryColor: '#FFB612',
};

function mockTeams(teams = [PACKERS]) {
  server.use(
    http.get(`${API_BASE_URL}/franchises`, () =>
      HttpResponse.json({ success: true, data: { franchises: teams } })
    ),
    http.get(`${API_BASE_URL}/franchises/team-1`, () =>
      HttpResponse.json({ success: true, data: { ...PACKERS, stadium: null } })
    ),
    http.get(`${API_BASE_URL}/franchises/team-1/roster`, () =>
      HttpResponse.json({ success: true, data: { roster: [] } })
    )
  );
}

beforeEach(() => {
  vi.clearAllMocks();
  resetNavigation();
  auth.user = { id: 'user-1' };
  auth.isLoading = false;
  auth.isConfigured = true;
  franchise.hasSelectedFranchise = false;
  franchise.selectedFranchise = null;
  franchise.isLoading = false;
  franchise.isAuthenticated = true;
  franchise.selectFranchise.mockResolvedValue(undefined);
  mockTeams();
});

describe('already-selected guard', () => {
  it('redirects to the dashboard when a franchise is already selected', async () => {
    franchise.hasSelectedFranchise = true;

    render(<FranchiseScreen />);

    await waitFor(() => {
      expect(router.push).toHaveBeenCalledWith('/jogar/dashboard');
    });
  });

  it('stays on the page when arriving with change: true', async () => {
    franchise.hasSelectedFranchise = true;
    setSearchParams('change=true');

    render(<FranchiseScreen />);

    await screen.findByTestId('franchise-page');
    expect(router.push).not.toHaveBeenCalled();
    expect(router.replace).not.toHaveBeenCalled();
  });

  it('does not redirect while the franchise is still loading', () => {
    franchise.hasSelectedFranchise = true;
    franchise.isLoading = true;

    render(<FranchiseScreen />);

    expect(router.push).not.toHaveBeenCalled();
    expect(router.replace).not.toHaveBeenCalled();
  });

  it('does not redirect an unauthenticated user', async () => {
    franchise.hasSelectedFranchise = true;
    franchise.isAuthenticated = false;

    render(<FranchiseScreen />);

    await screen.findByTestId('franchise-page');
    expect(router.push).not.toHaveBeenCalled();
    expect(router.replace).not.toHaveBeenCalled();
  });
});

describe('team list', () => {
  it('renders the teams returned by the API', async () => {
    render(<FranchiseScreen />);

    expect(await screen.findByTestId('division-NFC-North')).toBeInTheDocument();
    expect(screen.getAllByText(/Packers/).length).toBeGreaterThan(0);
  });

  // The error branch renders its own layout, without the franchise-page testid.
  it('shows an error instead of the team list when the request fails', async () => {
    server.use(http.get(`${API_BASE_URL}/franchises`, () => HttpResponse.error()));

    render(<FranchiseScreen />);

    expect(await screen.findByRole('alert')).toBeInTheDocument();
    expect(screen.queryByTestId('division-NFC-North')).not.toBeInTheDocument();
  });
});

describe('selecting a franchise', () => {
  it('opens the details modal when a team card is clicked', async () => {
    const user = userEvent.setup();
    render(<FranchiseScreen />);
    await screen.findByTestId('division-NFC-North');

    await user.click(screen.getAllByText(/Packers/)[0]!);

    await waitFor(() => {
      expect(screen.getByRole('dialog')).toBeInTheDocument();
    });
  });

  it('persists the franchise and navigates to the dashboard on confirm', async () => {
    const user = userEvent.setup();
    render(<FranchiseScreen />);
    await screen.findByTestId('division-NFC-North');
    await user.click(screen.getAllByText(/Packers/)[0]!);
    const confirm = await screen.findByTestId('select-franchise-button');

    await user.click(confirm);

    await waitFor(() => {
      expect(franchise.selectFranchise).toHaveBeenCalledWith(
        expect.objectContaining({ id: 'team-1', name: 'Packers', city: 'Green Bay' })
      );
    });
    await waitFor(() => {
      expect(router.push).toHaveBeenCalledWith('/jogar/dashboard');
    });
  });

  // selectFranchise persists to the database; a failure there must not send the
  // user to a dashboard for a franchise that was never saved.
  it('does not navigate when selectFranchise rejects', async () => {
    franchise.selectFranchise.mockRejectedValue(new Error('save failed'));
    const user = userEvent.setup();
    render(<FranchiseScreen />);
    await screen.findByTestId('division-NFC-North');
    await user.click(screen.getAllByText(/Packers/)[0]!);
    const confirm = await screen.findByTestId('select-franchise-button');

    await user.click(confirm);

    await waitFor(() => {
      expect(franchise.selectFranchise).toHaveBeenCalled();
    });
    expect(router.push).not.toHaveBeenCalled();
    expect(router.replace).not.toHaveBeenCalled();
  });
});
