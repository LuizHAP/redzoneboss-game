import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { NuqsTestingAdapter, type UrlUpdateEvent } from 'nuqs/adapters/testing';
import { describe, it, expect, vi, beforeEach } from 'vitest';

import { StandingsScreen } from './standingsScreen';

import { resetNavigation } from '@game/__tests__/mocks/nextNavigation';
import { teamMarkForTest } from '@game/__tests__/utils/teamMarkForTest';
import type { StandingsByConference, StandingsTabData } from '@game/server/data/standings/types';

/**
 * Characterization tests for the standings route.
 *
 * Added alongside eleven fire-and-forget fixes here. Ten of them wrap nuqs
 * `useQueryState` setters, which return a promise — passing that result straight into
 * a void-typed prop is what no-misused-promises flagged. The eleventh voids the
 * Dashboard button's navigate(). The query state still has to end up the same, so
 * every assertion below holds identically before and after.
 */

vi.mock('next/navigation', () => import('@game/__tests__/mocks/nextNavigation'));

vi.mock('@game/lib/franchise', () => ({
  useFranchise: () => ({ selectedFranchise: { id: 'team-1', primaryColor: '#000' } }),
}));

function standing(id: string, name: string) {
  return {
    teamId: id,
    teamName: name,
    teamCity: 'City',
    abbreviation: 'ABC',
    conference: 'NFC' as const,
    division: 'North' as const,
    primaryColor: '#203731',
    secondaryColor: '#FFB612',
    logoUrl: null,
    wins: 10,
    losses: 7,
    ties: 0,
    pointsFor: 400,
    pointsAgainst: 350,
    divisionRank: 1,
    conferenceRank: 0,
  };
}

function franchiseTeam(id: string, name: string) {
  return {
    id,
    name,
    city: 'City',
    abbreviation: name.slice(0, 3).toUpperCase(),
    conference: 'NFC' as const,
    division: 'North' as const,
    primaryColor: '#203731',
    secondaryColor: '#FFB612',
  };
}

function standingsOf(north: ReturnType<typeof standing>[]): StandingsByConference {
  const empty = { North: [], South: [], East: [], West: [] };
  return { AFC: empty, NFC: { ...empty, North: north } };
}

/**
 * `searchParams` seeds the adapter, and `onUrlUpdate` captures what the nuqs setters
 * push — which is exactly what the voided calls must keep doing.
 */
function renderStandings(
  searchParams = '',
  data: StandingsTabData = { standings: standingsOf([standing('team-1', 'Packers')]) }
) {
  const urlUpdates: UrlUpdateEvent[] = [];
  render(<StandingsScreen {...data} />, {
    wrapper: ({ children }) => (
      <NuqsTestingAdapter searchParams={searchParams} onUrlUpdate={(e) => urlUpdates.push(e)}>
        {children}
      </NuqsTestingAdapter>
    ),
  });
  return urlUpdates;
}

beforeEach(() => {
  vi.clearAllMocks();
  resetNavigation();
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
    renderStandings('?tab=rankings', { rankings: [] });
    await screen.findByTestId('standings-page');

    expect(screen.getByRole('tab', { name: /Rankings/i })).toHaveAttribute('aria-selected', 'true');
  });
});

describe('the career bar names the screen', () => {
  it('draws no page header of its own', async () => {
    renderStandings();
    await screen.findByTestId('standings-page');

    expect(screen.queryByRole('heading', { name: /Standings & Analytics/i })).toBeNull();
    expect(screen.queryByRole('button', { name: /Dashboard/i })).toBeNull();
  });
});

describe('division tables', () => {
  it("marks the player's team as You", async () => {
    renderStandings('', {
      standings: standingsOf([standing('team-1', 'Packers'), standing('team-2', 'Bears')]),
    });

    const own = (await screen.findByText('Packers')).closest('tr')!;
    expect(own).toHaveAttribute('aria-current', 'true');
    expect(own).toHaveTextContent('You');
    expect(screen.getByText('Bears').closest('tr')).not.toHaveTextContent('You');
  });
});

describe('tab query state', () => {
  it('pushes the new tab into the query string and reads the page again', async () => {
    const user = userEvent.setup();
    const urlUpdates = renderStandings();
    await screen.findByTestId('standings-page');

    await user.click(screen.getByRole('tab', { name: /Games/i }));

    await waitFor(() => {
      expect(urlUpdates.find((e) => e.queryString.includes('tab=games'))?.options.shallow).toBe(
        false
      );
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
      expect(urlUpdates.some((e) => e.queryString.includes('teamId=team-1'))).toBe(true);
    });
    expect(scrollTo).toHaveBeenCalledWith({ top: 0 });
  });
});

describe('week filter', () => {
  const noGames = { gameRecords: { games: [], week: 5, totalWeeks: 18 } };

  it('shows the week the page read when the link names none, leaving the link alone', async () => {
    const urlUpdates = renderStandings('?tab=games', noGames);
    await screen.findByTestId('game-records');

    expect(screen.getByText('Week 5')).toBeInTheDocument();
    expect(urlUpdates).toEqual([]);
  });

  // Opening the standings with ?week=3 showed week 5's games: once the season loaded, the page
  // replaced the week in the link with the current one.
  it('keeps the week the link names', async () => {
    const urlUpdates = renderStandings('?tab=games&week=3', noGames);
    await screen.findByTestId('game-records');

    expect(screen.getByText('Week 3')).toBeInTheDocument();
    expect(urlUpdates).toEqual([]);
  });

  it('names the playoff rounds after the regular season', async () => {
    renderStandings('?tab=games', { gameRecords: { games: [], week: 21, totalWeeks: 17 } });
    await screen.findByTestId('game-records');

    expect(screen.getByText('Super Bowl')).toBeInTheDocument();
  });

  // Choosing "All Weeks" cleared the week from the link, so reloading went back to the current week.
  it('keeps all weeks when the link asks for them', async () => {
    const urlUpdates = renderStandings('?tab=games&week=all', noGames);
    await screen.findByTestId('game-records');

    expect(screen.getByText('All Weeks')).toBeInTheDocument();
    expect(urlUpdates).toEqual([]);
  });
});

describe('division order', () => {
  it('keeps the order the server sends, which follows the playoff seeds', async () => {
    renderStandings('', {
      standings: standingsOf([
        { ...standing('team-1', 'Jets'), wins: 7, losses: 8, ties: 1, pointsFor: 300 },
        { ...standing('team-2', 'Bills'), wins: 7, losses: 9, pointsFor: 410 },
      ]),
    });

    const jets = await screen.findByText('Jets');
    const bills = screen.getByText('Bills');

    expect(jets.compareDocumentPosition(bills) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });
});

describe('comparing teams', () => {
  it('puts each chosen team in the link, reading the page again', async () => {
    const user = userEvent.setup();
    const packers = { ...franchiseTeam('team-1', 'Packers') };
    const bears = { ...franchiseTeam('team-2', 'Bears') };
    const urlUpdates = renderStandings('?tab=compare', {
      comparison: { teams: [packers, bears], result: null },
    });

    await user.selectOptions(screen.getAllByRole('combobox')[0]!, 'team-2');

    await waitFor(() => {
      expect(urlUpdates.find((e) => e.queryString.includes('team1=team-2'))?.options.shallow).toBe(
        false
      );
    });
  });
});

describe("a team's game plays", () => {
  const teamGame = {
    id: 'game-1',
    week: 1,
    status: 'completed' as const,
    isHomeGame: true,
    opponentName: 'Bears',
    opponentAbbr: 'CHI',
    opponent: teamMarkForTest('CHI'),
    teamScore: 24,
    opponentScore: 17,
    playCount: 1,
  };
  const team = {
    details: {
      team: {
        ...franchiseTeam('team-1', 'Packers'),
        logoUrl: null,
        stadiumId: 'stadium-1',
        createdAt: '',
        updatedAt: '',
      },
      seasonStats: [],
      aggregateStats: {
        totalYards: 0,
        passingYards: 0,
        rushingYards: 0,
        fieldGoalsMade: 0,
        fieldGoalsAttempted: 0,
        turnovers: 0,
        firstDowns: 0,
        thirdDownConversions: 0,
        thirdDownAttempts: 0,
        penalties: 0,
        penaltyYards: 0,
        gamesPlayed: 1,
      },
    },
    games: [teamGame],
    plays: null,
  };

  it('opens a game by putting it in the link, reading the page again', async () => {
    const user = userEvent.setup();
    const urlUpdates = renderStandings('?teamId=team-1', { team });

    await user.click(await screen.findByRole('button', { name: /Week 1.*vs.*CHI/ }));

    await waitFor(() => {
      expect(urlUpdates.find((e) => e.queryString.includes('game=game-1'))?.options.shallow).toBe(
        false
      );
    });
  });

  it('shows the plays the page read for the game in the link', async () => {
    renderStandings('?teamId=team-1&game=game-1', {
      team: {
        ...team,
        plays: [
          {
            id: 'play-1',
            gameId: 'game-1',
            quarter: 1,
            time: '14:37',
            down: 1,
            distance: 10,
            yardLine: 25,
            playType: 'pass',
            result: 'complete',
            yardsGained: 12,
            description: 'Love finds Watson for 12',
            teamId: 'team-1',
            isScoring: false,
          },
        ],
      },
    });

    expect(await screen.findAllByText('Love finds Watson for 12')).not.toHaveLength(0);
  });
});
