import { API_BASE_URL } from '@endzone/shared/constants/app';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import type { JSX } from 'react';
import { describe, it, expect, vi, beforeEach } from 'vitest';

import { Route } from './index';

import { server } from '@/__tests__/mocks/server';

/**
 * Characterization tests for the home route.
 *
 * Added alongside two fire-and-forget fixes here: `void navigate({ to: '/dashboard' })`
 * in the season-check effect, and wrapping `onClick={handleSignOut}` so the async
 * handler's promise is voided. Both must keep the same observable behavior, so every
 * assertion here holds identically before and after.
 */

const mockNavigate = vi.fn();
vi.mock('@tanstack/react-router', () => ({
  createFileRoute: () => (options: unknown) => ({ options }),
  useNavigate: () => mockNavigate,
  Link: ({ children, to }: { children: React.ReactNode; to: string }) => (
    <a href={to}>{children}</a>
  ),
}));

const auth = {
  user: null as { id: string } | null,
  signOut: vi.fn(),
  isLoading: false,
  isConfigured: true,
};

const franchise = {
  selectedFranchise: null as { id: string; name: string; city: string } | null,
  hasSelectedFranchise: false,
  isLoading: false,
  isAuthenticated: false,
};

vi.mock('@/lib/auth', () => ({ useAuth: () => auth }));
vi.mock('@/lib/franchise', () => ({ useFranchise: () => franchise }));

const HomePage = (Route as unknown as { options: { component: () => JSX.Element } }).options
  .component;

function withFranchise() {
  auth.user = { id: 'user-1' };
  franchise.selectedFranchise = { id: 'team-1', name: 'Packers', city: 'Green Bay' };
  franchise.hasSelectedFranchise = true;
  franchise.isAuthenticated = true;
}

function mockSeason(status: string | null) {
  server.use(
    http.get(`${API_BASE_URL}/schedule/season/current`, () =>
      HttpResponse.json({
        success: status !== null,
        data: status === null ? {} : { season: { id: 'season-1', status } },
      })
    )
  );
}

beforeEach(() => {
  vi.clearAllMocks();
  auth.user = null;
  auth.isLoading = false;
  auth.isConfigured = true;
  auth.signOut.mockResolvedValue({ error: null });
  franchise.selectedFranchise = null;
  franchise.hasSelectedFranchise = false;
  franchise.isLoading = false;
  franchise.isAuthenticated = false;
  mockSeason('regular');
});

describe('season auto-redirect', () => {
  it('redirects to the dashboard when an active season exists', async () => {
    withFranchise();

    render(<HomePage />);

    await waitFor(() => {
      expect(mockNavigate).toHaveBeenCalledWith({ to: '/dashboard' });
    });
  });

  it('stays put when the season is still upcoming', async () => {
    withFranchise();
    mockSeason('upcoming');

    render(<HomePage />);

    await waitFor(() => {
      expect(screen.getByText(/Continue as Green Bay Packers/i)).toBeInTheDocument();
    });
    expect(mockNavigate).not.toHaveBeenCalled();
  });

  it('never checks the season without a selected franchise', async () => {
    let called = false;
    server.use(
      http.get(`${API_BASE_URL}/schedule/season/current`, () => {
        called = true;
        return HttpResponse.json({ success: true, data: { season: { status: 'regular' } } });
      })
    );

    render(<HomePage />);

    await waitFor(() => {
      expect(screen.getByRole('heading', { level: 1 })).toBeInTheDocument();
    });
    expect(called).toBe(false);
    expect(mockNavigate).not.toHaveBeenCalled();
  });

  it('does not redirect when the season lookup fails', async () => {
    withFranchise();
    server.use(http.get(`${API_BASE_URL}/schedule/season/current`, () => HttpResponse.error()));

    render(<HomePage />);

    await waitFor(() => {
      expect(screen.getByText(/Continue as Green Bay Packers/i)).toBeInTheDocument();
    });
    expect(mockNavigate).not.toHaveBeenCalled();
  });
});

describe('sign out', () => {
  it('calls signOut when the button is clicked', async () => {
    withFranchise();
    mockSeason('upcoming');
    const user = userEvent.setup();
    render(<HomePage />);
    const button = await screen.findByRole('button', { name: /Sign Out/i });

    await user.click(button);

    await waitFor(() => {
      expect(auth.signOut).toHaveBeenCalledTimes(1);
    });
  });

  // Not covered on purpose: a rejecting signOut. `handleSignOut` has no catch, so the
  // rejection escapes as an unhandled rejection. Wrapping the onClick in `void` satisfies
  // no-misused-promises (a typing rule) but adds no error handling, and the behavior is
  // identical to before the wrap. Asserting on it here would just make the suite fail on
  // an unhandled rejection. Tracked as a follow-up in .ai/todo.md.
});
