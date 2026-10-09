import type { HubSnapshot } from '@endzone/shared/types/hub';
import {
  createMemoryHistory,
  createRootRoute,
  createRoute,
  createRouter,
  Outlet,
  RouterProvider,
} from '@tanstack/react-router';
import { render, screen, within } from '@testing-library/react';
import { describe, it, expect, beforeEach, vi } from 'vitest';

import { CareerBar } from './careerBar';

import { makeHubSnapshot } from '@/__tests__/mocks/hubSnapshot';
import type { CareerContextValue } from '@/lib/career/types';

let career: CareerContextValue;
let selectedTeam: { id: string } | null;

vi.mock('@/lib/career/careerProvider', () => ({ useCareer: () => career }));
vi.mock('@/lib/franchise', () => ({ useFranchise: () => ({ selectedFranchise: selectedTeam }) }));

const PATHS = [
  '/',
  '/dashboard',
  '/roster',
  '/schedule',
  '/standings',
  '/game/$gameId',
  '/login',
  '/signup',
  '/franchise',
  '/profile',
  '/help',
  '/about',
];

async function renderAt(path: string) {
  const rootRoute = createRootRoute({
    component: () => (
      <>
        <CareerBar />
        <Outlet />
      </>
    ),
  });
  const routes = PATHS.map((p) =>
    createRoute({
      getParentRoute: () => rootRoute,
      path: p,
      component: () => <div data-testid="route-ready" />,
    })
  );
  const router = createRouter({
    routeTree: rootRoute.addChildren(routes),
    history: createMemoryHistory({ initialEntries: [path] }),
  });
  await router.load();
  render(<RouterProvider router={router} />);
  await screen.findByTestId('route-ready');
}

function ready(snapshot: HubSnapshot = makeHubSnapshot()): CareerContextValue {
  return { snapshot, status: 'ready', error: null, reload: vi.fn() };
}

beforeEach(() => {
  career = ready();
  selectedTeam = { id: 'team-gb' };
});

describe('CareerBar', () => {
  it('shows the team and the moment of the season on HQ', async () => {
    await renderAt('/dashboard');

    const bar = screen.getByTestId('career-bar');
    expect(within(bar).getByRole('img', { name: 'Green Bay Packers' })).toBeInTheDocument();
    expect(within(bar).getByText('Green Bay Packers')).toBeInTheDocument();
    expect(within(bar).getByText('Week 7 · 2026 Regular Season · 3-3-0')).toBeInTheDocument();
  });

  it('shows the playoffs phase', async () => {
    const snapshot = makeHubSnapshot();
    career = ready({ ...snapshot, season: { ...snapshot.season!, status: 'playoffs' } });

    await renderAt('/dashboard');

    expect(screen.getByText('Week 7 · 2026 Playoffs · 3-3-0')).toBeInTheDocument();
  });

  it.each([
    ['regular', '2026 Regular Season · Complete · 3-3-0'],
    ['playoffs', '2026 Playoffs · Season over · 3-3-0'],
    ['completed', '2026 Season · Complete · 3-3-0'],
  ] as const)(
    'drops the week once the team has no games left in the %s phase',
    async (status, line) => {
      const snapshot = makeHubSnapshot();
      career = ready({
        ...snapshot,
        season: { ...snapshot.season!, status },
        weekCard: { state: 'noGames', game: null, nextGame: null, strength: null },
      });

      await renderAt('/dashboard');

      const bar = screen.getByTestId('career-bar');
      expect(within(bar).getByText(line)).toBeInTheDocument();
      expect(within(bar).queryByText(/^Week /)).not.toBeInTheDocument();
    }
  );

  it('says the season has not started when there is none, and keeps the tabs', async () => {
    career = ready(makeHubSnapshot({ season: null }));

    await renderAt('/dashboard');

    const bar = screen.getByTestId('career-bar');
    expect(within(bar).getByText('Green Bay Packers')).toBeInTheDocument();
    expect(
      within(bar).getByText(`${new Date().getFullYear()} Season · Not started`)
    ).toBeInTheDocument();
    expect(within(bar).queryByText(/^Week /)).not.toBeInTheDocument();
    expect(within(bar).getAllByRole('link')).toHaveLength(4);
  });

  it('has exactly the HQ, Roster, Schedule and Standings tabs', async () => {
    await renderAt('/schedule');

    const links = within(screen.getByTestId('career-bar')).getAllByRole('link');
    expect(links.map((link) => link.textContent)).toEqual([
      'HQ',
      'Roster',
      'Schedule',
      'Standings',
    ]);
    expect(links.map((link) => link.getAttribute('href'))).toEqual([
      '/dashboard',
      '/roster',
      '/schedule',
      '/standings',
    ]);
  });

  it.each([
    ['/dashboard', 'HQ'],
    ['/roster', 'Roster'],
    ['/schedule', 'Schedule'],
    ['/standings', 'Standings'],
  ])('marks the tab of %s as the current page', async (path, label) => {
    await renderAt(path);

    const bar = screen.getByTestId('career-bar');
    expect(within(bar).getByRole('link', { name: label })).toHaveAttribute('aria-current', 'page');
    for (const other of within(bar).getAllByRole('link')) {
      if (other.textContent !== label) expect(other).not.toHaveAttribute('aria-current');
    }
  });

  it.each(['/game/abc', '/login', '/signup', '/franchise', '/profile', '/help', '/about', '/'])(
    'renders nothing on %s',
    async (path) => {
      await renderAt(path);

      expect(screen.queryByTestId('career-bar')).not.toBeInTheDocument();
    }
  );

  it('renders nothing with no team selected', async () => {
    selectedTeam = null;

    await renderAt('/dashboard');

    expect(screen.queryByTestId('career-bar')).not.toBeInTheDocument();
  });

  it.each([
    ['before the first snapshot', { snapshot: null, status: 'loading', error: null }],
    ['after an error', { snapshot: makeHubSnapshot(), status: 'error', error: 'Boom' }],
  ] as const)('renders only the tabs %s', async (_, state) => {
    career = { ...state, reload: vi.fn() };

    await renderAt('/roster');

    const bar = screen.getByTestId('career-bar');
    expect(within(bar).getAllByRole('link')).toHaveLength(4);
    expect(within(bar).queryByText('Green Bay Packers')).not.toBeInTheDocument();
    expect(within(bar).queryByText(/^Week /)).not.toBeInTheDocument();
  });

  it('holds the place of the team while the first snapshot loads', async () => {
    career = { snapshot: null, status: 'loading', error: null, reload: vi.fn() };

    await renderAt('/roster');

    expect(screen.getByTestId('career-bar-placeholder')).toBeInTheDocument();
  });

  it('drops the placeholder once the snapshot fails', async () => {
    career = { snapshot: makeHubSnapshot(), status: 'error', error: 'Boom', reload: vi.fn() };

    await renderAt('/roster');

    expect(screen.queryByTestId('career-bar-placeholder')).not.toBeInTheDocument();
  });
});
