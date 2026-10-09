import { API_BASE_URL } from '@endzone/shared/constants/app';
import type { HubSnapshot } from '@endzone/shared/types/hub';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import type { JSX } from 'react';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';

import { Route } from './dashboard';

import { makeHubSnapshot, weekEightGame, weekSevenGame } from '@/__tests__/mocks/hubSnapshot';
import { server } from '@/__tests__/mocks/server';
import { CareerProvider } from '@/lib/career/careerProvider';

const mockNavigate = vi.fn();
vi.mock('@tanstack/react-router', () => ({
  createFileRoute: () => (options: unknown) => ({ options }),
  useNavigate: () => mockNavigate,
  useRouterState: ({ select }: { select: (s: { location: { pathname: string } }) => string }) =>
    select({ location: { pathname: '/dashboard' } }),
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
    id: 'team-gb',
    name: 'Packers',
    city: 'Green Bay',
    abbreviation: 'GB',
    conference: 'NFC',
    division: 'North',
    primaryColor: '#203731',
    secondaryColor: '#FFB612',
  };
}

let requests: string[] = [];

function serveHub(snapshot: HubSnapshot) {
  server.use(
    http.get(`${API_BASE_URL}/hub/team-gb`, () =>
      HttpResponse.json({ success: true, data: snapshot })
    )
  );
}

function renderHq() {
  return render(
    <CareerProvider>
      <DashboardPage />
    </CareerProvider>
  );
}

beforeEach(() => {
  vi.clearAllMocks();
  requests = [];
  franchise.selectedFranchise = null;
  franchise.isLoading = false;
  franchise.clearFranchise.mockResolvedValue(undefined);
  server.events.on('request:start', ({ request }) => {
    requests.push(`${request.method} ${new URL(request.url).pathname}`);
  });
});

afterEach(() => {
  server.events.removeAllListeners();
  vi.unstubAllGlobals();
});

describe('franchise guard', () => {
  it('redirects to franchise selection when none is selected', async () => {
    renderHq();

    await waitFor(() => {
      expect(mockNavigate).toHaveBeenCalledWith({ to: '/franchise', search: {} });
    });
  });

  it('does not redirect while the franchise is still loading', () => {
    franchise.isLoading = true;

    renderHq();

    expect(mockNavigate).not.toHaveBeenCalled();
  });
});

describe("the week's game", () => {
  it('shows the matchup and opens the game on Play', async () => {
    selectFranchise();
    serveHub(makeHubSnapshot());
    const user = userEvent.setup();
    renderHq();

    const card = await screen.findByTestId('week-game-card');
    expect(within(card).getByText('Saints')).toBeInTheDocument();
    await user.click(within(card).getByRole('button', { name: 'Play' }));

    expect(mockNavigate).toHaveBeenCalledWith({
      to: '/game/$gameId',
      params: { gameId: weekSevenGame.id },
    });
  });

  it('reopens the game in progress on Resume', async () => {
    selectFranchise();
    serveHub(
      makeHubSnapshot({
        weekCard: {
          state: 'inProgress',
          game: { ...weekSevenGame, status: 'in_progress' },
          nextGame: weekEightGame,
          strength: { home: 74, away: 71 },
        },
      })
    );
    const user = userEvent.setup();
    renderHq();

    await user.click(await screen.findByRole('button', { name: 'Resume' }));

    expect(mockNavigate).toHaveBeenCalledWith({
      to: '/game/$gameId',
      params: { gameId: weekSevenGame.id },
    });
  });

  it('loads all of HQ in one request', async () => {
    selectFranchise();
    serveHub(makeHubSnapshot());
    renderHq();

    await screen.findByTestId('week-game-card');
    await new Promise((resolve) => setTimeout(resolve, 50));

    for (const title of ['Roster pulse', 'Around the league', 'Recent results', 'NFC North']) {
      expect(screen.getByRole('heading', { name: title })).toBeInTheDocument();
    }
    expect(screen.getByText('Lambeau Field')).toBeInTheDocument();
    expect(screen.getByRole('tab', { name: 'Upcoming' })).toBeInTheDocument();
    expect(requests).toEqual(['GET /api/hub/team-gb']);
  });

  it('links the blocks to their screens', async () => {
    selectFranchise();
    serveHub(makeHubSnapshot());
    renderHq();
    await screen.findByTestId('week-game-card');

    expect(screen.getByRole('link', { name: 'Roster' })).toHaveAttribute('href', '/roster');
    expect(screen.getByRole('link', { name: 'Full schedule' })).toHaveAttribute(
      'href',
      '/schedule'
    );
    expect(screen.getByRole('link', { name: 'Standings' })).toHaveAttribute('href', '/standings');
  });
});

describe('advancing the week', () => {
  const season = makeHubSnapshot().season!;
  const byeWeek = makeHubSnapshot({
    weekCard: { state: 'weekDone', game: null, nextGame: weekEightGame, strength: null },
  });
  const weekEight = makeHubSnapshot({
    season: { ...season, currentWeek: 8 },
    weekCard: {
      state: 'gameDay',
      game: weekEightGame,
      nextGame: null,
      strength: { home: 70, away: 74 },
    },
  });

  function serveWeekSeven(advance: () => Response) {
    const advanceBodies: unknown[] = [];
    let hubCalls = 0;
    server.use(
      http.get(`${API_BASE_URL}/hub/team-gb`, () => {
        hubCalls += 1;
        return HttpResponse.json({ success: true, data: hubCalls === 1 ? byeWeek : weekEight });
      }),
      http.get(`${API_BASE_URL}/schedule/week/7`, () =>
        HttpResponse.json({
          success: true,
          data: {
            games: [
              { id: 'x', status: 'scheduled' },
              { id: 'y', status: 'completed' },
            ],
          },
        })
      ),
      http.post(`${API_BASE_URL}/schedule/game/:id/simulate`, () =>
        HttpResponse.json({ success: true })
      ),
      http.post(`${API_BASE_URL}/schedule/week/7/accelerate-background-simulation`, () =>
        HttpResponse.json({ success: true })
      ),
      http.post(`${API_BASE_URL}/schedule/advance-week`, async ({ request }) => {
        advanceBodies.push(await request.json());
        return advance();
      })
    );
    return advanceBodies;
  }

  const advanced = () =>
    HttpResponse.json({ success: true, data: { previousWeek: 7, currentWeek: 8 } });

  it('plays the rest of a bye week, closes it and shows the next week', async () => {
    selectFranchise();
    const advanceBodies = serveWeekSeven(advanced);
    const user = userEvent.setup();
    renderHq();

    await user.click(await screen.findByTestId('hq-advance-button'));

    await waitFor(() =>
      expect(screen.getByTestId('week-game-card')).toHaveAttribute('data-state', 'gameDay')
    );
    expect(within(screen.getByTestId('week-game-card')).getByText('Bears')).toBeVisible();
    expect(advanceBodies).toEqual([{ week: 7 }]);
    expect(requests).toEqual([
      'GET /api/hub/team-gb',
      'GET /api/schedule/week/7',
      'POST /api/schedule/game/x/simulate',
      'POST /api/schedule/week/7/accelerate-background-simulation',
      'POST /api/schedule/advance-week',
      'GET /api/hub/team-gb',
    ]);
  });

  it('advances once on a double press', async () => {
    selectFranchise();
    const advanceBodies = serveWeekSeven(advanced);
    const user = userEvent.setup();
    renderHq();

    await user.dblClick(await screen.findByTestId('hq-advance-button'));

    await waitFor(() =>
      expect(screen.getByTestId('week-game-card')).toHaveAttribute('data-state', 'gameDay')
    );
    expect(advanceBodies).toHaveLength(1);
    expect(requests.filter((r) => r === 'GET /api/schedule/week/7')).toHaveLength(1);
  });

  it('says the week did not advance and keeps HQ usable', async () => {
    selectFranchise();
    serveWeekSeven(() =>
      HttpResponse.json(
        { success: false, error: { message: 'Database down', statusCode: 500 } },
        { status: 500 }
      )
    );
    const user = userEvent.setup();
    renderHq();

    await user.click(await screen.findByTestId('hq-advance-button'));

    expect(await screen.findByText('The week did not advance.')).toBeInTheDocument();
    expect(screen.getByText('Database down')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Try again' })).toBeEnabled();
    expect(screen.getByTestId('dashboard-page')).toBeInTheDocument();
  });
});
