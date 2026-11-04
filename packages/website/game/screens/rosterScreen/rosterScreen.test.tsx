import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, it, expect, vi, beforeEach } from 'vitest';

import { RosterScreen } from './rosterScreen';

import { resetNavigation } from '@game/__tests__/mocks/nextNavigation';
import type { Player } from '@game/lib/roster/types';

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
    payroll: { payroll: 125_900_000, salaryCap: 301_100_000, salaryFloor: 253_050_000 },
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
  it('shows the same payroll block as the Central, with the floor warning', async () => {
    renderRoster();

    expect(await screen.findByText('$125.9M')).toBeInTheDocument();
    expect(screen.getByText('$175.2M cap space')).toBeInTheDocument();
    expect(screen.getByText('$127.2M below the $253.1M floor')).toBeInTheDocument();
    expect(screen.getByText('Counts the whole roster')).toBeInTheDocument();
  });

  it("shows each player's photo in the list, and the number of one with none", async () => {
    const photographed = {
      ...player('p1', 'Aaron'),
      photoUrl: 'https://static.www.nfl.com/image/upload/f_auto,q_auto/league/abc123',
    };
    const faceless = { ...player('p2', 'Kedon'), number: 17, photoUrl: null };
    render(<RosterScreen {...rosterOf([photographed, faceless])} />);

    expect(await screen.findByRole('img', { name: 'Aaron Player' })).toBeInTheDocument();
    expect(screen.queryByRole('img', { name: 'Kedon Player' })).not.toBeInTheDocument();
    expect(screen.getAllByText('17')).toHaveLength(2);
  });

  it('renders the roster the page read', async () => {
    renderRoster();

    expect(await screen.findByTestId('roster-page')).toBeInTheDocument();
    expect(screen.getAllByText(/Aaron/).length).toBeGreaterThan(0);
  });

  it('shows the counters, the status tabs and the players grouped by position, without a page header', async () => {
    renderRoster();

    expect(await screen.findByRole('region', { name: 'Roster summary' })).toHaveTextContent(
      'of 53 allowed'
    );
    expect(screen.getByRole('tab', { name: /All/ })).toHaveAttribute('aria-selected', 'true');
    expect(screen.getByText('QB · 1')).toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: /Roster Management/i })).not.toBeInTheDocument();
  });

  it('switches between the list and the grid', async () => {
    const user = userEvent.setup();
    renderRoster();

    await user.click(await screen.findByRole('button', { name: 'Grid' }));

    expect(screen.queryByRole('table')).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Aaron Player/ })).toBeInTheDocument();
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

describe('change team', () => {
  it('is not offered on the roster', async () => {
    renderRoster();
    await screen.findByTestId('roster-page');

    expect(screen.queryByRole('button', { name: /Change Team/i })).not.toBeInTheDocument();
  });
});
