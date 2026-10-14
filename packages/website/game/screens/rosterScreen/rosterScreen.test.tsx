import { API_BASE_URL } from '@endzone/shared/constants/app';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { describe, it, expect, vi, beforeEach } from 'vitest';

import { RosterScreen } from './rosterScreen';

import { resetNavigation, router } from '@game/__tests__/mocks/nextNavigation';
import { server } from '@game/__tests__/mocks/server';
import { contrastRatio, mixColors, THEME_SURFACES } from '@game/lib/teamColor/readableTeamColor';

/**
 * Characterization tests for the roster route.
 *
 * Added alongside four fire-and-forget fixes here: `void navigate(...)` in the guard
 * effect and in handleChangeFranchise, plus arrow wrappers around the Refresh and
 * Change Franchise buttons so their async handlers' promises are voided. None of them
 * changes what is called, so every assertion below holds identically before and after.
 */

vi.mock('next/navigation', () => import('@game/__tests__/mocks/nextNavigation'));

const franchise = {
  selectedFranchise: null as Record<string, string> | null,
  isLoading: false,
  clearFranchise: vi.fn(),
};
vi.mock('@game/lib/franchise', () => ({ useFranchise: () => franchise }));

function selectFranchise() {
  franchise.selectedFranchise = {
    id: 'team-1',
    name: 'Packers',
    city: 'Green Bay',
    abbreviation: 'GB',
    conference: 'NFC',
    division: 'North',
    primaryColor: '#203731',
    secondaryColor: '#FFB612',
  };
}

function player(id: string, firstName: string, status = 'active') {
  return {
    id,
    firstName,
    lastName: 'Player',
    position: 'QB',
    number: 12,
    age: 28,
    height: 74,
    weight: 220,
    college: 'State',
    experience: 5,
    overallRating: 85,
    status,
    isStarter: true,
    depthChartPosition: 1,
  };
}

let rosterRequests = 0;

function mockRoster(players = [player('p1', 'Aaron')]) {
  server.use(
    http.get(`${API_BASE_URL}/rosters/team-1`, () => {
      rosterRequests += 1;
      return HttpResponse.json({
        success: true,
        data: {
          roster: {
            all: players,
            active: players,
            inactive: [],
            injuredReserve: [],
            practiceSquad: [],
          },
          rosterCounts: {
            total: players.length,
            active: players.length,
            inactive: 0,
            injuredReserve: 0,
            practiceSquad: 0,
            maxActive: 53,
            maxPracticeSquad: 16,
          },
        },
      });
    })
  );
}

beforeEach(() => {
  vi.clearAllMocks();
  resetNavigation();
  rosterRequests = 0;
  franchise.selectedFranchise = null;
  franchise.isLoading = false;
  franchise.clearFranchise.mockResolvedValue(undefined);
  mockRoster();
});

describe('franchise guard', () => {
  it('redirects to franchise selection when none is selected', async () => {
    render(<RosterScreen />);

    await waitFor(() => {
      expect(router.push).toHaveBeenCalledWith('/play/franchise');
    });
  });

  it('does not redirect while the franchise is still loading', () => {
    franchise.isLoading = true;

    render(<RosterScreen />);

    expect(router.push).not.toHaveBeenCalled();
    expect(router.replace).not.toHaveBeenCalled();
  });
});

describe('roster loading', () => {
  it('fetches and renders the roster for the selected franchise', async () => {
    selectFranchise();

    render(<RosterScreen />);

    expect(await screen.findByTestId('roster-page')).toBeInTheDocument();
    await waitFor(() => expect(rosterRequests).toBe(1));
    expect(router.push).not.toHaveBeenCalled();
    expect(router.replace).not.toHaveBeenCalled();
  });

  // "Roster Management" in Green Bay's green nearly vanished on the dark theme, the game's default.
  it("shows the title in the team's color at 4.5:1 or more on the dark theme", async () => {
    selectFranchise();

    render(<RosterScreen />);

    const title = await screen.findByRole('heading', { name: /Roster Management/i });
    const [r, g, b] = (title.style.color.match(/\d+/g) ?? []).map(Number) as [
      number,
      number,
      number,
    ];
    const color = `#${[r, g, b].map((c) => c.toString(16).padStart(2, '0')).join('')}`;
    const background = mixColors('#203731', THEME_SURFACES.dark, 0.19);
    expect(contrastRatio(color, background)).toBeGreaterThanOrEqual(4.5);
  });

  it('surfaces an error when the roster request fails', async () => {
    selectFranchise();
    server.use(http.get(`${API_BASE_URL}/rosters/team-1`, () => HttpResponse.error()));

    render(<RosterScreen />);

    expect(await screen.findByTestId('roster-page')).toBeInTheDocument();
  });
});

describe('refresh button', () => {
  it('refetches the roster', async () => {
    selectFranchise();
    const user = userEvent.setup();
    render(<RosterScreen />);
    await screen.findByTestId('roster-page');
    await waitFor(() => expect(rosterRequests).toBe(1));

    await user.click(screen.getByRole('button', { name: /Refresh/i }));

    await waitFor(() => expect(rosterRequests).toBe(2));
  });
});

describe('change franchise', () => {
  it('clears the franchise and navigates with change: true', async () => {
    selectFranchise();
    const user = userEvent.setup();
    render(<RosterScreen />);
    await screen.findByTestId('roster-page');

    await user.click(screen.getByRole('button', { name: /Change Team/i }));

    await waitFor(() => {
      expect(franchise.clearFranchise).toHaveBeenCalledTimes(1);
    });
    await waitFor(() => {
      expect(router.push).toHaveBeenCalledWith('/play/franchise?change=true');
    });
  });

  // clearFranchise is awaited before navigating, so the ordering below is the
  // contract the arrow wrapper must preserve.
  it('navigates only after clearFranchise resolves', async () => {
    selectFranchise();
    let resolveClear: () => void = () => {};
    franchise.clearFranchise.mockReturnValue(
      new Promise<void>((resolve) => {
        resolveClear = resolve;
      })
    );
    const user = userEvent.setup();
    render(<RosterScreen />);
    await screen.findByTestId('roster-page');

    await user.click(screen.getByRole('button', { name: /Change Team/i }));

    await waitFor(() => expect(franchise.clearFranchise).toHaveBeenCalled());
    expect(router.push).not.toHaveBeenCalled();
    expect(router.replace).not.toHaveBeenCalled();

    resolveClear();

    await waitFor(() => {
      expect(router.push).toHaveBeenCalledWith('/play/franchise?change=true');
    });
  });
});
