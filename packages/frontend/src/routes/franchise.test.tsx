import { API_BASE_URL } from '@endzone/shared/constants/app';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import type { JSX } from 'react';
import { describe, it, expect, vi, beforeEach } from 'vitest';

import { Route } from './franchise';

import { server } from '@/__tests__/mocks/server';

/**
 * Characterization tests for the franchise selection route.
 *
 * Added alongside five fire-and-forget fixes here: `void navigate({ to: '/dashboard' })`
 * in the already-selected guard and after a successful selection, plus arrow wrappers
 * around the two team-card onClick handlers and the modal's onSelect. None of them
 * changes what is called, so every assertion below holds identically before and after.
 */

const mockNavigate = vi.fn();
const mockSearch = { change: false as boolean | undefined };
vi.mock('@tanstack/react-router', () => ({
  createFileRoute: () => (options: unknown) => ({ options, useSearch: () => mockSearch }),
  useNavigate: () => mockNavigate,
  Link: ({ children, to }: { children: React.ReactNode; to: string }) => (
    <a href={to}>{children}</a>
  ),
}));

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
vi.mock('@/lib/auth', () => ({ useAuth: () => auth }));
vi.mock('@/lib/franchise', () => ({ useFranchise: () => franchise }));

const FranchisePage = (Route as unknown as { options: { component: () => JSX.Element } }).options
  .component;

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
  mockSearch.change = false;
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

    render(<FranchisePage />);

    await waitFor(() => {
      expect(mockNavigate).toHaveBeenCalledWith({ to: '/dashboard' });
    });
  });

  it('stays on the page when arriving with change: true', async () => {
    franchise.hasSelectedFranchise = true;
    mockSearch.change = true;

    render(<FranchisePage />);

    await screen.findByTestId('franchise-page');
    expect(mockNavigate).not.toHaveBeenCalled();
  });

  it('does not redirect while the franchise is still loading', () => {
    franchise.hasSelectedFranchise = true;
    franchise.isLoading = true;

    render(<FranchisePage />);

    expect(mockNavigate).not.toHaveBeenCalled();
  });

  it('does not redirect an unauthenticated user', async () => {
    franchise.hasSelectedFranchise = true;
    franchise.isAuthenticated = false;

    render(<FranchisePage />);

    await screen.findByTestId('franchise-page');
    expect(mockNavigate).not.toHaveBeenCalled();
  });
});

describe('team list', () => {
  it('renders the teams returned by the API', async () => {
    render(<FranchisePage />);

    expect(await screen.findByTestId('division-NFC-North')).toBeInTheDocument();
    expect(screen.getAllByText(/Packers/).length).toBeGreaterThan(0);
  });

  // The error branch renders its own layout, without the franchise-page testid.
  it('shows an error instead of the team list when the request fails', async () => {
    server.use(http.get(`${API_BASE_URL}/franchises`, () => HttpResponse.error()));

    render(<FranchisePage />);

    expect(await screen.findByRole('alert')).toBeInTheDocument();
    expect(screen.queryByTestId('division-NFC-North')).not.toBeInTheDocument();
  });
});

describe('selecting a franchise', () => {
  it('opens the details modal when a team card is clicked', async () => {
    const user = userEvent.setup();
    render(<FranchisePage />);
    await screen.findByTestId('division-NFC-North');

    await user.click(screen.getAllByText(/Packers/)[0]!);

    await waitFor(() => {
      expect(screen.getByRole('dialog')).toBeInTheDocument();
    });
  });

  it('persists the franchise and navigates to the dashboard on confirm', async () => {
    const user = userEvent.setup();
    render(<FranchisePage />);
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
      expect(mockNavigate).toHaveBeenCalledWith({ to: '/dashboard' });
    });
  });

  // selectFranchise persists to the database; a failure there must not send the
  // user to a dashboard for a franchise that was never saved.
  it('does not navigate when selectFranchise rejects', async () => {
    franchise.selectFranchise.mockRejectedValue(new Error('save failed'));
    const user = userEvent.setup();
    render(<FranchisePage />);
    await screen.findByTestId('division-NFC-North');
    await user.click(screen.getAllByText(/Packers/)[0]!);
    const confirm = await screen.findByTestId('select-franchise-button');

    await user.click(confirm);

    await waitFor(() => {
      expect(franchise.selectFranchise).toHaveBeenCalled();
    });
    expect(mockNavigate).not.toHaveBeenCalled();
  });
});
