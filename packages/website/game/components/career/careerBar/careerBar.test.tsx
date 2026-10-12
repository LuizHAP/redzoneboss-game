import type { HubSnapshot } from '@endzone/shared/types/hub';
import { render, screen, within } from '@testing-library/react';
import { describe, it, expect, beforeEach, vi } from 'vitest';

import { CareerBar } from './careerBar';

import { makeHubSnapshot } from '@game/__tests__/mocks/hubSnapshot';
import { resetNavigation, setPathname } from '@game/__tests__/mocks/nextNavigation';
import { withCityOnlyTeams } from '@game/__tests__/utils/renderInDemoLeague';
import type { CareerContextValue } from '@game/lib/career/types';

let career: CareerContextValue;
let selectedTeam: { id: string } | null;

vi.mock('next/navigation', () => import('@game/__tests__/mocks/nextNavigation'));
vi.mock('@game/lib/career/careerProvider', () => ({ useCareer: () => career }));
vi.mock('@game/lib/franchise', () => ({
  useFranchise: () => ({ selectedFranchise: selectedTeam }),
}));

function renderAt(path: string) {
  setPathname(path);
  render(<CareerBar />);
}

function ready(snapshot: HubSnapshot = makeHubSnapshot()): CareerContextValue {
  return { snapshot, status: 'ready', error: null, reload: vi.fn() };
}

beforeEach(() => {
  resetNavigation();
  career = ready();
  selectedTeam = { id: 'team-gb' };
});

describe('CareerBar', () => {
  it('shows the team and the moment of the season on HQ', () => {
    renderAt('/jogar/dashboard');

    const bar = screen.getByTestId('career-bar');
    expect(within(bar).getByRole('img', { name: 'Green Bay Packers' })).toBeInTheDocument();
    expect(within(bar).getByText('Green Bay Packers')).toBeInTheDocument();
    expect(within(bar).getByText('Week 7 · 2026 Regular Season · 3-3-0')).toBeInTheDocument();
  });

  it('names a city-only team once', () => {
    career = ready(withCityOnlyTeams(makeHubSnapshot()));

    renderAt('/jogar/dashboard');

    const bar = screen.getByTestId('career-bar');
    expect(within(bar).getByRole('img', { name: 'Green Bay' })).toBeInTheDocument();
    expect(within(bar).getByText('Green Bay')).toBeInTheDocument();
    expect(bar).not.toHaveTextContent('Packers');
  });

  it('shows the playoffs phase', () => {
    const snapshot = makeHubSnapshot();
    career = ready({ ...snapshot, season: { ...snapshot.season!, status: 'playoffs' } });

    renderAt('/jogar/dashboard');

    expect(screen.getByText('Week 7 · 2026 Playoffs · 3-3-0')).toBeInTheDocument();
  });

  it.each([
    ['regular', '2026 Regular Season · Complete · 3-3-0'],
    ['playoffs', '2026 Playoffs · Season over · 3-3-0'],
    ['completed', '2026 Season · Complete · 3-3-0'],
  ] as const)('drops the week once the team has no games left in the %s phase', (status, line) => {
    const snapshot = makeHubSnapshot();
    career = ready({
      ...snapshot,
      season: { ...snapshot.season!, status },
      weekCard: { state: 'noGames', game: null, nextGame: null, strength: null },
    });

    renderAt('/jogar/dashboard');

    const bar = screen.getByTestId('career-bar');
    expect(within(bar).getByText(line)).toBeInTheDocument();
    expect(within(bar).queryByText(/^Week /)).not.toBeInTheDocument();
  });

  it('says the season has not started when there is none, and keeps the tabs', () => {
    career = ready(makeHubSnapshot({ season: null }));

    renderAt('/jogar/dashboard');

    const bar = screen.getByTestId('career-bar');
    expect(within(bar).getByText('Green Bay Packers')).toBeInTheDocument();
    expect(
      within(bar).getByText(`${new Date().getFullYear()} Season · Not started`)
    ).toBeInTheDocument();
    expect(within(bar).queryByText(/^Week /)).not.toBeInTheDocument();
    expect(within(bar).getAllByRole('link')).toHaveLength(4);
  });

  it('has exactly the HQ, Roster, Schedule and Standings tabs', () => {
    renderAt('/jogar/schedule');

    const links = within(screen.getByTestId('career-bar')).getAllByRole('link');
    expect(links.map((link) => link.textContent)).toEqual([
      'HQ',
      'Roster',
      'Schedule',
      'Standings',
    ]);
    expect(links.map((link) => link.getAttribute('href'))).toEqual([
      '/jogar/dashboard',
      '/jogar/roster',
      '/jogar/schedule',
      '/jogar/standings',
    ]);
  });

  it.each([
    ['/jogar/dashboard', 'HQ'],
    ['/jogar/roster', 'Roster'],
    ['/jogar/schedule', 'Schedule'],
    ['/jogar/standings', 'Standings'],
  ])('marks the tab of %s as the current page', (path, label) => {
    renderAt(path);

    const bar = screen.getByTestId('career-bar');
    expect(within(bar).getByRole('link', { name: label })).toHaveAttribute('aria-current', 'page');
    for (const other of within(bar).getAllByRole('link')) {
      if (other.textContent !== label) expect(other).not.toHaveAttribute('aria-current');
    }
  });

  it.each([
    '/jogar/game/abc',
    '/jogar/login',
    '/jogar/signup',
    '/jogar/franchise',
    '/jogar/profile',
    '/jogar/help',
    '/jogar/about',
    '/jogar',
  ])('renders nothing on %s', (path) => {
    renderAt(path);

    expect(screen.queryByTestId('career-bar')).not.toBeInTheDocument();
  });

  it('renders nothing with no team selected', () => {
    selectedTeam = null;

    renderAt('/jogar/dashboard');

    expect(screen.queryByTestId('career-bar')).not.toBeInTheDocument();
  });

  it.each([
    ['before the first snapshot', { snapshot: null, status: 'loading', error: null }],
    ['after an error', { snapshot: makeHubSnapshot(), status: 'error', error: 'Boom' }],
  ] as const)('renders only the tabs %s', (_, state) => {
    career = { ...state, reload: vi.fn() };

    renderAt('/jogar/roster');

    const bar = screen.getByTestId('career-bar');
    expect(within(bar).getAllByRole('link')).toHaveLength(4);
    expect(within(bar).queryByText('Green Bay Packers')).not.toBeInTheDocument();
    expect(within(bar).queryByText(/^Week /)).not.toBeInTheDocument();
  });

  it('holds the place of the team while the first snapshot loads', () => {
    career = { snapshot: null, status: 'loading', error: null, reload: vi.fn() };

    renderAt('/jogar/roster');

    expect(screen.getByTestId('career-bar-placeholder')).toBeInTheDocument();
  });

  it('drops the placeholder once the snapshot fails', () => {
    career = { snapshot: makeHubSnapshot(), status: 'error', error: 'Boom', reload: vi.fn() };

    renderAt('/jogar/roster');

    expect(screen.queryByTestId('career-bar-placeholder')).not.toBeInTheDocument();
  });
});
