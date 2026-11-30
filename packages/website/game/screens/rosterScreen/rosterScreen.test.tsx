import type { OpenInjury } from '@endzone/league/repositories/injury/types';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, it, expect, vi, beforeEach } from 'vitest';

import { RosterScreen } from './rosterScreen';

import { makeHubSnapshot } from '@game/__tests__/mocks/hubSnapshot';
import { resetNavigation } from '@game/__tests__/mocks/nextNavigation';
import type { Player } from '@game/lib/roster/types';

import { trackEvent } from '@/lib/analytics/trackEvent';

vi.mock('@/lib/analytics/trackEvent', () => ({ trackEvent: vi.fn() }));
vi.mock('next/navigation', () => import('@game/__tests__/mocks/nextNavigation'));

const franchise = {
  selectedFranchise: null as Record<string, string> | null,
  isLoading: false,
};
vi.mock('@game/lib/franchise', () => ({ useFranchise: () => franchise }));

const releasePlayer = vi.fn();
vi.mock('@game/server/actions/releasePlayer', () => ({
  releasePlayer: (input: unknown) => releasePlayer(input),
}));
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

function rosterOf(players = [player('p1', 'Aaron')], injuries: Record<string, OpenInjury> = {}) {
  return {
    injuries,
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
    hubRoster: {
      ...makeHubSnapshot().roster,
      payroll: 125_900_000,
      salaryCap: 301_100_000,
      salaryFloor: 253_050_000,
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
  setPlayerStatus.mockResolvedValue({ ok: true, data: { id: 'p1', status: 'inactive' } });
  vi.spyOn(console, 'error').mockImplementation(() => {});
});

describe('roster', () => {
  it('shows the team rating and the top players beside the payroll, which stays', async () => {
    renderRoster();

    expect(
      await screen.findByRole('heading', { name: 'Team OVR and top players' })
    ).toBeInTheDocument();
    expect(screen.getByText('Team OVR')).toBeInTheDocument();
    expect(screen.getByText('M. Hill')).toBeInTheDocument();
    expect(screen.getByText('$125.9M')).toBeInTheDocument();
  });

  it('shows neither block without the hub', () => {
    render(<RosterScreen {...rosterOf()} hubRoster={null} />);

    expect(screen.queryByText('Team OVR and top players')).not.toBeInTheDocument();
    expect(screen.queryByText('Payroll')).not.toBeInTheDocument();
  });

  it('shows the payroll block with the floor warning', async () => {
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

describe('releasing a player', () => {
  it('asks for a confirmation with the cap space gained, instead of moving him to free agent', async () => {
    const user = userEvent.setup();
    renderRoster();

    await user.click((await screen.findAllByText(/Aaron/))[0]!);
    await user.click(await screen.findByRole('button', { name: /Cut Player/i }));

    const dialog = await screen.findByTestId('release-dialog');
    expect(within(dialog).getByText('Release Aaron Player?')).toBeInTheDocument();
    expect(within(dialog).getByRole('row', { name: /Cap space/ })).toHaveTextContent(
      '$175.20M$176.20M'
    );
    expect(screen.queryByTestId('player-details-modal')).not.toBeInTheDocument();
    expect(setPlayerStatus).not.toHaveBeenCalled();
    expect(releasePlayer).not.toHaveBeenCalled();
  });

  it('releases him on confirmation and closes the dialog', async () => {
    releasePlayer.mockResolvedValue({ ok: true, data: { spaceGained: 1_000_000 } });
    const user = userEvent.setup();
    renderRoster();

    await user.click((await screen.findAllByText(/Aaron/))[0]!);
    await user.click(await screen.findByRole('button', { name: /Cut Player/i }));
    await user.click(await screen.findByRole('button', { name: 'Release player' }));

    await waitFor(() => expect(releasePlayer).toHaveBeenCalledWith({ playerId: 'p1' }));
    await waitFor(() => expect(screen.queryByTestId('release-dialog')).not.toBeInTheDocument());
  });

  it('keeps the dialog open with the reason when the league blocks the release', async () => {
    releasePlayer.mockResolvedValue({
      ok: false,
      error: 'release_blocked',
      code: 'min_active',
      message: 'Your active roster needs at least 46 players. Sign someone before releasing him.',
    });
    const user = userEvent.setup();
    renderRoster();

    await user.click((await screen.findAllByText(/Aaron/))[0]!);
    await user.click(await screen.findByRole('button', { name: /Cut Player/i }));
    await user.click(await screen.findByRole('button', { name: 'Release player' }));

    expect(await screen.findByText(/needs at least 46 players/)).toBeInTheDocument();
    expect(screen.getByTestId('release-dialog')).toBeInTheDocument();
  });
});

describe('change team', () => {
  it('is not offered on the roster', async () => {
    renderRoster();
    await screen.findByTestId('roster-page');

    expect(screen.queryByRole('button', { name: /Change Team/i })).not.toBeInTheDocument();
  });
});

const HURT: OpenInjury = {
  id: 'i1',
  playerId: 'p1',
  name: 'hamstring',
  weeksLeft: 5,
  seasonEnding: false,
  returnWeek: 9,
  irWeek: null,
  irWeeksLeft: null,
  canActivate: false,
  activateBlockedBy: '5 weeks left on the injury',
};

describe('injuries', () => {
  const two = () => [player('p1', 'Aaron'), player('p2', 'Kedon')];

  it('marks the hurt player in the list and the grid, and nobody else, and still counts him active', async () => {
    const user = userEvent.setup();
    render(<RosterScreen {...rosterOf(two(), { p1: HURT })} />);

    expect(await screen.findByLabelText('Out for 5 weeks')).toHaveTextContent('Out · 5 wks');
    expect(screen.getAllByLabelText(/^Out for/)).toHaveLength(1);
    expect(screen.getByRole('tab', { name: /Active/ })).toHaveTextContent('2');

    await user.click(screen.getByRole('button', { name: 'Grid' }));

    expect(screen.getAllByLabelText(/^Out for/)).toHaveLength(1);
  });

  it("shows the hurt player's injury, offers Place on IR with its hint and counts the view", async () => {
    const user = userEvent.setup();
    render(<RosterScreen {...rosterOf(two(), { p1: HURT })} />);

    await user.click((await screen.findAllByText(/Aaron/))[0]!);

    const section = await screen.findByTestId('player-injury-section');
    expect(within(section).getByText('Hamstring')).toBeInTheDocument();
    expect(within(section).getByText('Week 9')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Place on IR/ })).toHaveAttribute(
      'title',
      'Injured for 5 more weeks: Place on IR is available.'
    );
    expect(trackEvent).toHaveBeenCalledWith('feature_used', { feature: 'roster.injured_player' });
  });

  it('shows a healthy player no section and no Place on IR, and sends nothing', async () => {
    const user = userEvent.setup();
    render(<RosterScreen {...rosterOf(two(), { p1: HURT })} />);

    await user.click((await screen.findAllByText(/Kedon/))[0]!);

    expect(await screen.findByRole('button', { name: /Bench Player/ })).toBeInTheDocument();
    expect(screen.queryByTestId('player-injury-section')).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Place on IR/ })).not.toBeInTheDocument();
    expect(trackEvent).not.toHaveBeenCalledWith('feature_used', {
      feature: 'roster.injured_player',
    });
  });

  it("shows the server's refusal of an activation in an alert and keeps the window open", async () => {
    setPlayerStatus.mockResolvedValue({
      ok: false,
      error: 'not_allowed',
      message: "Can't activate yet: 3 weeks left on the injury.",
    });
    const user = userEvent.setup();
    const onIr = { ...player('p1', 'Aaron', 'injured_reserve') };
    render(<RosterScreen {...rosterOf([onIr], { p1: { ...HURT, weeksLeft: 3 } })} />);

    await user.click((await screen.findAllByText(/Aaron/))[0]!);
    await user.click(await screen.findByRole('button', { name: /Activate/ }));

    expect(await screen.findByRole('alert')).toHaveTextContent("Can't activate yet: 3 weeks left");
    expect(screen.getByTestId('player-details-modal')).toBeInTheDocument();
  });
});
