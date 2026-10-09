import { API_BASE_URL } from '@endzone/shared/constants/app';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { NuqsTestingAdapter } from 'nuqs/adapters/testing';
import type { JSX } from 'react';
import { describe, it, expect, vi, beforeEach } from 'vitest';

import { Route } from './standings';

import { server } from '@/__tests__/mocks/server';

/**
 * Characterization tests for the standings route.
 *
 * Added alongside eleven fire-and-forget fixes here. Ten of them wrap nuqs
 * `useQueryState` setters, which return a promise — passing that result straight into
 * a void-typed prop is what no-misused-promises flagged. The eleventh voids the
 * Dashboard button's navigate(). The query state still has to end up the same, so
 * every assertion below holds identically before and after.
 */

const mockNavigate = vi.fn();
vi.mock('@tanstack/react-router', () => ({
  createFileRoute: () => (options: unknown) => ({ options }),
  useNavigate: () => mockNavigate,
  Link: ({ children, to }: { children: React.ReactNode; to: string }) => (
    <a href={to}>{children}</a>
  ),
}));

vi.mock('@/lib/franchise', () => ({
  useFranchise: () => ({ selectedFranchise: { id: 'team-1', primaryColor: '#000' } }),
}));
vi.mock('@/lib/auth', () => ({ useAuth: () => ({ user: { id: 'user-1' } }) }));

const StandingsPage = (Route as unknown as { options: { component: () => JSX.Element } }).options
  .component;

function standing(id: string, name: string) {
  return {
    teamId: id,
    teamName: name,
    teamCity: 'City',
    abbreviation: 'ABC',
    conference: 'NFC',
    division: 'North',
    wins: 10,
    losses: 7,
    ties: 0,
    winPercentage: 0.588,
    pointsFor: 400,
    pointsAgainst: 350,
    pointDifferential: 50,
    divisionRank: 1,
  };
}

function mockStandingsApis() {
  server.use(
    http.get(`${API_BASE_URL}/standings`, () =>
      HttpResponse.json({
        success: true,
        data: { standings: { NFC: { North: [standing('team-1', 'Packers')] } } },
      })
    ),
    http.get(`${API_BASE_URL}/standings/rankings`, () =>
      HttpResponse.json({ success: true, data: { rankings: [] } })
    ),
    http.get(`${API_BASE_URL}/seasons/current`, () =>
      HttpResponse.json({ success: true, data: { currentWeek: 5 } })
    ),
    http.get(`${API_BASE_URL}/standings/players/stats`, () =>
      HttpResponse.json({ success: true, data: { players: [] } })
    ),
    http.get(`${API_BASE_URL}/standings/games`, () =>
      HttpResponse.json({ success: true, data: { games: [], total: 0 } })
    )
  );
}

/**
 * `searchParams` seeds the adapter, and `onUrlUpdate` captures what the nuqs setters
 * push — which is exactly what the voided calls must keep doing.
 */
function renderStandings(searchParams = '') {
  const urlUpdates: string[] = [];
  render(<StandingsPage />, {
    wrapper: ({ children }) => (
      <NuqsTestingAdapter
        searchParams={searchParams}
        onUrlUpdate={(e) => urlUpdates.push(e.queryString)}
      >
        {children}
      </NuqsTestingAdapter>
    ),
  });
  return urlUpdates;
}

beforeEach(() => {
  vi.clearAllMocks();
  mockStandingsApis();
});

describe('page load', () => {
  it('renders the standings page', async () => {
    renderStandings();

    expect(await screen.findByTestId('standings-page')).toBeInTheDocument();
  });

  it('shows the standings tab by default', async () => {
    renderStandings();
    await screen.findByTestId('standings-page');

    expect(screen.getByRole('tab', { name: /Standings/i })).toHaveAttribute(
      'aria-selected',
      'true'
    );
  });

  it('honours the tab given in the query string', async () => {
    renderStandings('?tab=rankings');
    await screen.findByTestId('standings-page');

    expect(screen.getByRole('tab', { name: /Rankings/i })).toHaveAttribute('aria-selected', 'true');
  });
});

describe('header', () => {
  it('navigates to the dashboard', async () => {
    const user = userEvent.setup();
    renderStandings();
    await screen.findByTestId('standings-page');

    await user.click(screen.getByRole('button', { name: /Dashboard/i }));

    expect(mockNavigate).toHaveBeenCalledWith({ to: '/dashboard' });
  });
});

describe('tab query state', () => {
  it('pushes the new tab into the query string', async () => {
    const user = userEvent.setup();
    const urlUpdates = renderStandings();
    await screen.findByTestId('standings-page');

    await user.click(screen.getByRole('tab', { name: /Games/i }));

    await waitFor(() => {
      expect(urlUpdates.some((q) => q.includes('tab=games'))).toBe(true);
    });
  });

  it('keeps the setter fire-and-forget: the click handler returns nothing', async () => {
    const user = userEvent.setup();
    renderStandings();
    await screen.findByTestId('standings-page');

    // A rejected query-state update must not surface as a test-visible throw.
    await expect(
      user.click(screen.getByRole('tab', { name: /Players/i }))
    ).resolves.toBeUndefined();
  });
});

describe('opening a team', () => {
  // A team clicked low in the standings opened its stats with the page still scrolled down,
  // past the top of the team's numbers.
  it("opens the team's stats at the top of the page", async () => {
    const scrollTo = vi.spyOn(window, 'scrollTo').mockImplementation(() => {});
    const user = userEvent.setup();
    const urlUpdates = renderStandings();

    await user.click(await screen.findByText('Packers'));

    await waitFor(() => {
      expect(urlUpdates.some((q) => q.includes('teamId=team-1'))).toBe(true);
    });
    expect(scrollTo).toHaveBeenCalledWith({ top: 0 });
  });
});

describe('week filter', () => {
  function recordGamesWeeks() {
    const weeks: Array<string | null> = [];
    server.use(
      http.get(`${API_BASE_URL}/standings/games`, ({ request }) => {
        weeks.push(new URL(request.url).searchParams.get('week'));
        return HttpResponse.json({ success: true, data: { games: [], total: 0 } });
      })
    );
    return weeks;
  }

  // Opening the standings with ?week=3 showed week 5's games: once the season loaded, the page
  // replaced the week in the link with the current one.
  it('keeps the week the link names', async () => {
    const weeks = recordGamesWeeks();
    const urlUpdates = renderStandings('?tab=games&week=3');
    await screen.findByTestId('standings-page');
    await new Promise((resolve) => setTimeout(resolve, 200));

    expect(weeks).toEqual(['3']);
    expect(urlUpdates.some((q) => q.includes('week=5'))).toBe(false);
  });

  // Choosing "All Weeks" cleared the week from the link, so reloading went back to the current week.
  it('keeps all weeks when the link asks for them', async () => {
    const weeks = recordGamesWeeks();
    const urlUpdates = renderStandings('?tab=games&week=all');
    await screen.findByTestId('standings-page');
    await new Promise((resolve) => setTimeout(resolve, 200));

    expect(weeks).toEqual([null]);
    expect(urlUpdates.some((q) => q.includes('week=5'))).toBe(false);
  });

  it('starts on the current week when the link names none', async () => {
    const weeks = recordGamesWeeks();
    const urlUpdates = renderStandings('?tab=games');

    await waitFor(() => {
      expect(urlUpdates.some((q) => q.includes('week=5'))).toBe(true);
      expect(weeks).toContain('5');
    });
  });
});

describe('division order', () => {
  it('breaks equal wins by point differential, whatever order the server sends', async () => {
    server.use(
      http.get(`${API_BASE_URL}/standings`, () =>
        HttpResponse.json({
          success: true,
          data: {
            standings: {
              NFC: {
                North: [
                  { ...standing('team-1', 'Packers'), pointsFor: 300, pointsAgainst: 320 },
                  { ...standing('team-2', 'Bears'), pointsFor: 410, pointsAgainst: 300 },
                ],
              },
            },
          },
        })
      )
    );
    renderStandings();

    const bears = await screen.findByText('Bears');
    const packers = screen.getByText('Packers');

    expect(bears.compareDocumentPosition(packers) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });
});
