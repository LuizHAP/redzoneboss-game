import type { HubSnapshot } from '@endzone/shared/types/hub';
import { render, screen, within, cleanup } from '@testing-library/react';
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

const draftBlock = {
  state: 'waiting' as const,
  currentOverall: 1,
  currentSlot: { overall: 1, round: 1, pickInRound: 1 },
  nextCoachSlot: { overall: 14, round: 1, pickInRound: 14 },
  totalPicks: 224,
  classSize: 262,
  coachPickCount: 7,
  coachPicksLeft: 7,
  rookiesSigned: 0,
  rookiePayroll: 0,
  topPick: null,
  rosterOver: null,
};

describe('CareerBar', () => {
  it('shows the Renewals tab, after Market, only while contracts can be renewed', () => {
    career = ready({ ...makeHubSnapshot(), renewals: null });
    renderAt('/play/dashboard');
    expect(screen.queryByRole('link', { name: 'Renewals' })).not.toBeInTheDocument();

    cleanup();
    career = ready({
      ...makeHubSnapshot(),
      renewals: {
        window: 'open',
        total: 3,
        renewed: 0,
        space: 1,
        leaving: 3,
        leavingPlayers: [],
        topLeaving: null,
      },
    });
    renderAt('/play/renewals');
    const tabs = screen.getAllByRole('link').map((link) => link.textContent);
    expect(tabs.indexOf('Renewals')).toBe(tabs.indexOf('Market') + 1);
    expect(screen.getByRole('link', { name: 'Renewals' })).toHaveAttribute('aria-current', 'page');
  });

  it('keeps Grupos last, after Renewals and Draft when they show', () => {
    career = ready({
      ...makeHubSnapshot(),
      draft: draftBlock,
      renewals: {
        window: 'open',
        total: 3,
        renewed: 0,
        space: 1,
        leaving: 3,
        leavingPlayers: [],
        topLeaving: null,
      },
    });

    renderAt('/play/dashboard');

    const tabs = within(screen.getByTestId('career-bar'))
      .getAllByRole('link')
      .map((link) => link.textContent);
    expect(tabs.slice(-3)).toEqual(['Renewals', 'Draft', 'Grupos']);
  });

  it('has no Draft tab without a draft', () => {
    renderAt('/play/dashboard');

    expect(screen.queryByRole('link', { name: 'Draft' })).not.toBeInTheDocument();
  });

  it('shows the Draft tab and the draft in the season line while the draft exists', () => {
    career = ready({ ...makeHubSnapshot(), draft: draftBlock });

    renderAt('/play/draft');

    expect(screen.getByRole('link', { name: 'Draft' })).toHaveAttribute('aria-current', 'page');
    expect(screen.getByText('2026 Offseason · Draft in progress · 3-3-0')).toBeInTheDocument();
  });

  it('keeps the Draft tab, with the usual season line, once the draft is complete', () => {
    career = ready({ ...makeHubSnapshot(), draft: { ...draftBlock, state: 'complete' } });

    renderAt('/play/dashboard');

    expect(screen.getByRole('link', { name: 'Draft' })).toBeInTheDocument();
    expect(screen.getByText('Week 7 · 2026 Regular Season · 3-3-0')).toBeInTheDocument();
  });

  it('shows the team and the moment of the season on HQ', () => {
    renderAt('/play/dashboard');

    const bar = screen.getByTestId('career-bar');
    expect(within(bar).getByRole('img', { name: 'Green Bay Packers' })).toBeInTheDocument();
    expect(within(bar).getByText('Green Bay Packers')).toBeInTheDocument();
    expect(within(bar).getByText('Week 7 · 2026 Regular Season · 3-3-0')).toBeInTheDocument();
  });

  it('names a city-only team once', () => {
    career = ready(withCityOnlyTeams(makeHubSnapshot()));

    renderAt('/play/dashboard');

    const bar = screen.getByTestId('career-bar');
    expect(within(bar).getByRole('img', { name: 'Green Bay' })).toBeInTheDocument();
    expect(within(bar).getByText('Green Bay')).toBeInTheDocument();
    expect(bar).not.toHaveTextContent('Packers');
  });

  it('shows the playoff round and the seed', () => {
    const snapshot = makeHubSnapshot();
    career = ready({
      ...snapshot,
      season: { ...snapshot.season!, status: 'playoffs', currentWeek: 20, totalWeeks: 18 },
      playoffs: { round: 'divisional', seeds: { AFC: [], NFC: [] }, teamSeed: 2, teamFinish: null },
    });

    renderAt('/play/dashboard');

    expect(
      screen.getByText('Divisional round · 2026 Season · 3-3-0 · NFC #2 seed')
    ).toBeInTheDocument();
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
      weekCard: {
        state: 'noGames',
        game: null,
        nextGame: null,
        strength: null,
        offWeek: null,
        advance: null,
      },
    });

    renderAt('/play/dashboard');

    const bar = screen.getByTestId('career-bar');
    expect(within(bar).getByText(line)).toBeInTheDocument();
    expect(within(bar).queryByText(/^Week /)).not.toBeInTheDocument();
  });

  it('says the season has not started when there is none, and keeps the tabs', () => {
    career = ready(makeHubSnapshot({ season: null }));

    renderAt('/play/dashboard');

    const bar = screen.getByTestId('career-bar');
    expect(within(bar).getByText('Green Bay Packers')).toBeInTheDocument();
    expect(
      within(bar).getByText(`${new Date().getFullYear()} Season · Not started`)
    ).toBeInTheDocument();
    expect(within(bar).queryByText(/^Week /)).not.toBeInTheDocument();
    expect(within(bar).getAllByRole('link')).toHaveLength(8);
  });

  it('has exactly the HQ, Roster, Schedule, Standings, News, Job, Market and Grupos tabs', () => {
    renderAt('/play/schedule');

    const links = within(screen.getByTestId('career-bar')).getAllByRole('link');
    expect(links.map((link) => link.textContent)).toEqual([
      'HQ',
      'Roster',
      'Schedule',
      'Standings',
      'News',
      'Job',
      'Market',
      'Grupos',
    ]);
    expect(links.map((link) => link.getAttribute('href'))).toEqual([
      '/play/dashboard',
      '/play/roster',
      '/play/schedule',
      '/play/standings',
      '/play/news',
      '/play/job',
      '/play/market',
      '/play/groups',
    ]);
  });

  it.each([
    ['/play/dashboard', 'HQ'],
    ['/play/news', 'News'],
    ['/play/job', 'Job'],
    ['/play/roster', 'Roster'],
    ['/play/schedule', 'Schedule'],
    ['/play/standings', 'Standings'],
    ['/play/market', 'Market'],
  ])('marks the tab of %s as the current page', (path, label) => {
    renderAt(path);

    const bar = screen.getByTestId('career-bar');
    expect(within(bar).getByRole('link', { name: label })).toHaveAttribute('aria-current', 'page');
    for (const other of within(bar).getAllByRole('link')) {
      if (other.textContent !== label) expect(other).not.toHaveAttribute('aria-current');
    }
  });

  it.each([
    '/play/game/abc',
    '/play/login',
    '/play/signup',
    '/play/franchise',
    '/play/profile',
    '/play/help',
    '/play/about',
    '/play',
  ])('renders nothing on %s', (path) => {
    renderAt(path);

    expect(screen.queryByTestId('career-bar')).not.toBeInTheDocument();
  });

  it('renders nothing with no team selected', () => {
    selectedTeam = null;

    renderAt('/play/dashboard');

    expect(screen.queryByTestId('career-bar')).not.toBeInTheDocument();
  });

  it.each([
    ['before the first snapshot', { snapshot: null, status: 'loading', error: null }],
    ['after an error', { snapshot: makeHubSnapshot(), status: 'error', error: 'Boom' }],
  ] as const)('renders only the tabs %s', (_, state) => {
    career = { ...state, reload: vi.fn() };

    renderAt('/play/roster');

    const bar = screen.getByTestId('career-bar');
    expect(within(bar).getAllByRole('link')).toHaveLength(8);
    expect(within(bar).queryByText('Green Bay Packers')).not.toBeInTheDocument();
    expect(within(bar).queryByText(/^Week /)).not.toBeInTheDocument();
  });

  it('holds the place of the team while the first snapshot loads', () => {
    career = { snapshot: null, status: 'loading', error: null, reload: vi.fn() };

    renderAt('/play/roster');

    expect(screen.getByTestId('career-bar-placeholder')).toBeInTheDocument();
  });

  it('drops the placeholder once the snapshot fails', () => {
    career = { snapshot: makeHubSnapshot(), status: 'error', error: 'Boom', reload: vi.fn() };

    renderAt('/play/roster');

    expect(screen.queryByTestId('career-bar-placeholder')).not.toBeInTheDocument();
  });

  it('hides the one-coach tabs when the snapshot carries a league week', () => {
    career = ready({
      ...makeHubSnapshot(),
      league: {
        leagueId: 'l',
        groupId: 'g',
        week: 1,
        deadlineAt: null,
        seats: [],
        own: { teamId: 'team-gb', ready: false, gameState: 'unplayed', againstHuman: false },
        lastClose: null,
        closing: false,
        champion: null,
        clubNames: {},
      },
    });
    renderAt('/play/dashboard');

    for (const name of ['Job', 'Market', 'Renewals', 'Draft']) {
      expect(screen.queryByRole('link', { name })).not.toBeInTheDocument();
    }
    expect(screen.getByRole('link', { name: 'Grupos' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Minha carreira' })).toBeInTheDocument();
  });

  it('shows no world switch for a solo career', () => {
    renderAt('/play/dashboard');

    expect(screen.queryByRole('button', { name: 'Minha carreira' })).not.toBeInTheDocument();
  });
});
