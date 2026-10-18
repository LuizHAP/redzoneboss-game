import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, it, expect, vi, beforeEach } from 'vitest';

import { RosterScreen } from './rosterScreen';

import { resetNavigation, router } from '@game/__tests__/mocks/nextNavigation';
import type { Player } from '@game/components/roster/playerCard';
import { contrastRatio, mixColors, THEME_SURFACES } from '@game/lib/teamColor/readableTeamColor';

vi.mock('next/navigation', () => import('@game/__tests__/mocks/nextNavigation'));

const franchise = {
  selectedFranchise: null as Record<string, string> | null,
  isLoading: false,
  clearFranchise: vi.fn(),
};
vi.mock('@game/lib/franchise', () => ({ useFranchise: () => franchise }));

const setPlayerStatus = vi.fn();
vi.mock('@game/server/actions/roster/setPlayerStatus', () => ({
  setPlayerStatus: (input: unknown) => setPlayerStatus(input),
}));
vi.mock('@game/server/actions/roster/readPlayerDevelopment', () => ({
  readPlayerDevelopment: () => Promise.resolve({ ok: false, error: 'failed' }),
}));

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

function player(id: string, firstName: string, status: Player['status'] = 'active'): Player {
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
    salary: 1_000_000,
    contractYears: 2,
    status,
    isStarter: true,
    depthChartPosition: 1,
  };
}

function rosterOf(players = [player('p1', 'Aaron')]) {
  return {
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
  };
}

function renderRoster() {
  return render(<RosterScreen {...rosterOf()} />);
}

beforeEach(() => {
  vi.clearAllMocks();
  resetNavigation();
  selectFranchise();
  franchise.isLoading = false;
  franchise.clearFranchise.mockResolvedValue(undefined);
  setPlayerStatus.mockResolvedValue({ ok: true, data: { id: 'p1', status: 'inactive' } });
  vi.spyOn(console, 'error').mockImplementation(() => {});
});

describe('roster', () => {
  it('renders the roster the page read', async () => {
    renderRoster();

    expect(await screen.findByTestId('roster-page')).toBeInTheDocument();
    expect(screen.getAllByText(/Aaron/).length).toBeGreaterThan(0);
  });

  // "Roster Management" in Green Bay's green nearly vanished on the dark theme, the game's default.
  it("shows the title in the team's color at 4.5:1 or more on the dark theme", async () => {
    renderRoster();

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
});

describe('player status', () => {
  it("moves the player through the action and closes the player's window", async () => {
    const user = userEvent.setup();
    renderRoster();

    await user.click((await screen.findAllByText(/Aaron/))[0]!);
    await user.click(await screen.findByRole('button', { name: /Bench Player/i }));

    await waitFor(() =>
      expect(setPlayerStatus).toHaveBeenCalledWith({ playerId: 'p1', status: 'inactive' })
    );
    await waitFor(() =>
      expect(screen.queryByRole('button', { name: /Bench Player/i })).not.toBeInTheDocument()
    );
  });

  it("keeps the window open with the server's reason when the move is refused", async () => {
    setPlayerStatus.mockResolvedValue({
      ok: false,
      error: 'not_allowed',
      message: 'Active roster is full',
    });
    const user = userEvent.setup();
    renderRoster();

    await user.click((await screen.findAllByText(/Aaron/))[0]!);
    await user.click(await screen.findByRole('button', { name: /Bench Player/i }));

    expect(await screen.findByText('Active roster is full')).toBeInTheDocument();
  });
});

describe('refresh button', () => {
  it('reads the page again on the server', async () => {
    const user = userEvent.setup();
    renderRoster();

    await user.click(await screen.findByRole('button', { name: /Refresh/i }));

    expect(router.refresh).toHaveBeenCalledOnce();
  });
});

describe('change franchise', () => {
  it('clears the franchise and navigates with change: true', async () => {
    const user = userEvent.setup();
    renderRoster();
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
    let resolveClear: () => void = () => {};
    franchise.clearFranchise.mockReturnValue(
      new Promise<void>((resolve) => {
        resolveClear = resolve;
      })
    );
    const user = userEvent.setup();
    renderRoster();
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
