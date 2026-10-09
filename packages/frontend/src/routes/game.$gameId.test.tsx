import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import type { JSX } from 'react';
import { describe, it, expect, vi, beforeEach } from 'vitest';

import { Route } from './game.$gameId';

import { server } from '@/__tests__/mocks/server';

/**
 * Characterization tests for the game route's non-playing branches.
 *
 * Added alongside wrapping the "Back to Schedule" onClick so `navigate()`'s promise is
 * voided. The destination must be unchanged, so every assertion here holds identically
 * before and after.
 *
 * Worth knowing about this route: a failing `/games/:gameId` does NOT reach the error
 * branch — it falls back to hard-coded demo teams (`useMockData`). The error branch is
 * only reachable when the game loads but the franchise lookups fail, which is the setup
 * used below.
 */

const API = 'http://localhost:3001/api';

const mockNavigate = vi.fn();
vi.mock('@tanstack/react-router', () => ({
  createFileRoute: () => (options: unknown) => ({
    options,
    useParams: () => ({ gameId: 'game-1' }),
  }),
  useNavigate: () => mockNavigate,
}));

// The route reads env.apiUrl, not API_BASE_URL — pin them together so the MSW handlers
// below actually intercept instead of the request failing into the mock-data fallback.
vi.mock('@/lib/env', () => ({
  env: {
    apiUrl: 'http://localhost:3001/api',
    mode: 'test',
    isDev: false,
    isProd: false,
    baseUrl: '/',
    e2eAuth: false,
  },
}));

const loadedFranchise = {
  selectedFranchise: { id: 'team-1', primaryColor: '#000', secondaryColor: '#fff' },
  isLoading: false,
};
let franchise: {
  selectedFranchise: typeof loadedFranchise.selectedFranchise | null;
  isLoading: boolean;
} = loadedFranchise;
vi.mock('@/lib/franchise', () => ({
  useFranchise: () => franchise,
}));

// The live broadcast tree owns the simulation engine; stub it out so only this route's
// loading/error/fallback branches are under test.
vi.mock('@/components/liveGameUi/liveGameBroadcast', () => ({
  LiveGameBroadcast: ({ userTeamId }: { userTeamId: string | null }) => (
    <div data-testid="live-game-broadcast" data-user-team-id={userTeamId ?? ''} />
  ),
}));

const GamePage = (Route as unknown as { options: { component: () => JSX.Element } }).options
  .component;

function gameLoadsButTeamsFail() {
  server.use(
    http.get(`${API}/games/:gameId`, () =>
      HttpResponse.json({
        success: true,
        data: { id: 'game-1', homeTeamId: 'team-1', awayTeamId: 'team-2' },
      })
    ),
    http.get(`${API}/franchises/:id`, () => HttpResponse.json({ success: false }, { status: 404 }))
  );
}

function gameAndTeamsLoad() {
  server.use(
    http.get(`${API}/games/:gameId`, () =>
      HttpResponse.json({
        success: true,
        data: { id: 'game-1', homeTeamId: 'team-1', awayTeamId: 'team-2' },
      })
    ),
    http.get(`${API}/franchises/:id`, ({ params }) =>
      HttpResponse.json({
        success: true,
        data: {
          id: params.id,
          name: `Team ${String(params.id)}`,
          city: 'Somewhere',
          abbreviation: 'TST',
          primaryColor: '#111',
          secondaryColor: '#222',
        },
      })
    ),
    http.get(`${API}/standings/team/:id/record`, () =>
      HttpResponse.json({ success: false }, { status: 404 })
    )
  );
}

beforeEach(() => {
  vi.clearAllMocks();
  franchise = loadedFranchise;
});

describe('error state', () => {
  it('shows the error heading when the team lookups fail', async () => {
    gameLoadsButTeamsFail();

    render(<GamePage />);

    expect(await screen.findByText('Error Loading Game')).toBeInTheDocument();
    expect(screen.getByText('Failed to load team data')).toBeInTheDocument();
    expect(screen.queryByTestId('live-game-broadcast')).not.toBeInTheDocument();
  });

  it('navigates back to the schedule from the error state', async () => {
    gameLoadsButTeamsFail();
    const user = userEvent.setup();
    render(<GamePage />);
    const button = await screen.findByRole('button', { name: /Back to Schedule/i });

    await user.click(button);

    expect(mockNavigate).toHaveBeenCalledWith({ to: '/schedule' });
  });
});

describe('demo fallback', () => {
  it('renders the broadcast with demo teams when the game lookup fails', async () => {
    server.use(
      http.get(`${API}/games/:gameId`, () => HttpResponse.json({ success: false }, { status: 500 }))
    );

    render(<GamePage />);

    // Documented behavior: the failure is swallowed in favor of hard-coded demo teams.
    await waitFor(() => {
      expect(screen.getByTestId('live-game-broadcast')).toBeInTheDocument();
    });
    expect(screen.queryByText('Error Loading Game')).not.toBeInTheDocument();
  });

  it('renders the broadcast when both game and team lookups succeed', async () => {
    gameAndTeamsLoad();

    render(<GamePage />);

    await waitFor(() => {
      expect(screen.getByTestId('live-game-broadcast')).toBeInTheDocument();
    });
  });
});

describe("user's team", () => {
  // Opening a game link directly mounts the page before the franchise has loaded.
  it('controls the franchise team even when the franchise loads after the page mounts', async () => {
    gameAndTeamsLoad();
    franchise = { selectedFranchise: null, isLoading: true };
    const { rerender } = render(<GamePage />);

    franchise = loadedFranchise;
    rerender(<GamePage />);

    await waitFor(() => {
      expect(screen.getByTestId('live-game-broadcast')).toHaveAttribute(
        'data-user-team-id',
        'team-1'
      );
    });
  });
});
