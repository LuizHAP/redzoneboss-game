import { API_BASE_URL } from '@endzone/shared/constants/app';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { delay, http, HttpResponse } from 'msw';
import type { JSX } from 'react';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';

import { Route } from './dashboard';

import { makeHubSnapshot } from '@/__tests__/mocks/hubSnapshot';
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
  selectedFranchise: { id: 'team-gb' } as Record<string, string> | null,
  isLoading: false,
  clearFranchise: vi.fn(),
};
vi.mock('@/lib/franchise', () => ({ useFranchise: () => franchise }));

const DashboardPage = (Route as unknown as { options: { component: () => JSX.Element } }).options
  .component;

const RESET_CONFIRMATION =
  'Are you sure you want to reset the season? This will delete all games and team stats. This action cannot be undone.';

let requests: string[] = [];

function renderHq() {
  return render(
    <CareerProvider>
      <DashboardPage />
    </CareerProvider>
  );
}

function serveHubSequence(...responses: Array<() => Response | Promise<Response>>) {
  let call = 0;
  server.use(
    http.get(`${API_BASE_URL}/hub/team-gb`, () => {
      const respond = responses[Math.min(call, responses.length - 1)]!;
      call += 1;
      return respond();
    })
  );
}

const content = () => HttpResponse.json({ success: true, data: makeHubSnapshot() });
const noSeason = () =>
  HttpResponse.json({ success: true, data: makeHubSnapshot({ season: null, weekCard: null }) });
const serverError = () =>
  HttpResponse.json(
    { success: false, error: { message: 'Boom', statusCode: 500 } },
    { status: 500 }
  );

beforeEach(() => {
  vi.clearAllMocks();
  requests = [];
  franchise.selectedFranchise = { id: 'team-gb' };
  franchise.clearFranchise.mockResolvedValue(undefined);
  server.events.on('request:start', ({ request }) => {
    requests.push(`${request.method} ${new URL(request.url).pathname}`);
  });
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
  server.events.removeAllListeners();
  vi.unstubAllGlobals();
});

describe('HQ page states', () => {
  it('shows a placeholder of the layout until the snapshot arrives', async () => {
    serveHubSequence(async () => {
      await delay(50);
      return content();
    });
    renderHq();

    expect(screen.getByTestId('hq-skeleton')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Change Team/ })).not.toBeInTheDocument();
    expect(await screen.findByTestId('week-game-card')).toBeInTheDocument();
    expect(screen.queryByTestId('hq-skeleton')).not.toBeInTheDocument();
  });

  it('explains a failed load and loads again on Try again', async () => {
    serveHubSequence(serverError, content);
    const user = userEvent.setup();
    renderHq();

    expect(await screen.findByText("Couldn't load your franchise")).toBeInTheDocument();
    expect(
      screen.getByText("The server didn't respond. Your save is safe — nothing was simulated.")
    ).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Try again' }));

    expect(await screen.findByTestId('week-game-card')).toBeInTheDocument();
    expect(requests.filter((r) => r === 'GET /api/hub/team-gb')).toHaveLength(2);
  });

  it('starts a season with the same requests as before, then reloads HQ', async () => {
    const bodies: Record<string, unknown> = {};
    serveHubSequence(noSeason, content);
    server.use(
      http.post(`${API_BASE_URL}/schedule/season`, async ({ request }) => {
        bodies.season = await request.json();
        return HttpResponse.json({ success: true, data: { season: { id: 'season-new' } } });
      }),
      http.post(`${API_BASE_URL}/schedule/generate`, async ({ request }) => {
        bodies.generate = await request.json();
        return HttpResponse.json({ success: true, data: {} });
      })
    );
    const user = userEvent.setup();
    renderHq();

    expect(await screen.findByText('No active season')).toBeInTheDocument();
    expect(screen.getByText(`${new Date().getFullYear()} Season`)).toBeInTheDocument();
    expect(
      screen.getByText(
        'Your franchise is ready. Starting the season generates the 17-week schedule for all 32 teams.'
      )
    ).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Start season' }));

    expect(await screen.findByTestId('week-game-card')).toBeInTheDocument();
    expect(bodies.season).toEqual({ year: new Date().getFullYear(), setAsCurrent: true });
    expect(bodies.generate).toEqual({ seasonId: 'season-new', startDate: expect.any(String) });
    expect(requests).toEqual([
      'GET /api/hub/team-gb',
      'POST /api/schedule/season',
      'POST /api/schedule/generate',
      'GET /api/hub/team-gb',
    ]);
  });

  it('says no games are left, with the final record and a link to the schedule', async () => {
    serveHubSequence(() =>
      HttpResponse.json({
        success: true,
        data: makeHubSnapshot({
          weekCard: { state: 'noGames', game: null, nextGame: null, strength: null },
        }),
      })
    );
    renderHq();

    const card = await screen.findByTestId('week-game-card');
    expect(within(card).getByText('Regular season complete')).toBeInTheDocument();
    expect(within(card).getByText(/^Green Bay finished 3-3-0/)).toBeInTheDocument();
    expect(within(card).getByRole('link', { name: 'View schedule' })).toHaveAttribute(
      'href',
      '/schedule'
    );
  });

  it.each([
    ['the content', content],
    ['the error', serverError],
    ['no season', noSeason],
  ])('keeps the development tools in %s state', async (_, respond) => {
    serveHubSequence(respond);
    renderHq();

    expect(await screen.findByRole('button', { name: /Change Team/ })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Reset Season' })).toBeInTheDocument();
  });
});

describe('development tools', () => {
  it('clears the team and opens the franchise selection on Change Team', async () => {
    serveHubSequence(content);
    const user = userEvent.setup();
    renderHq();

    await user.click(await screen.findByRole('button', { name: /Change Team/ }));

    await waitFor(() => expect(franchise.clearFranchise).toHaveBeenCalledTimes(1));
    expect(mockNavigate).toHaveBeenCalledWith({ to: '/franchise', search: { change: true } });
  });

  it.each([
    [true, ['POST /api/schedule/reset-season']],
    [false, []],
  ])('resets the season only once confirmed (%s)', async (confirmed, expected) => {
    vi.stubGlobal(
      'confirm',
      vi.fn(() => confirmed)
    );
    serveHubSequence(content);
    server.use(
      http.post(`${API_BASE_URL}/schedule/reset-season`, () => HttpResponse.json({ success: true }))
    );
    const user = userEvent.setup();
    renderHq();

    await user.click(await screen.findByRole('button', { name: 'Reset Season' }));

    expect(window.confirm).toHaveBeenCalledWith(RESET_CONFIRMATION);
    await waitFor(() => expect(requests.filter((r) => r.startsWith('POST'))).toEqual(expected));
  });
});
