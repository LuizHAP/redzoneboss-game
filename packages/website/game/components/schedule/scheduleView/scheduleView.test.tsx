import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';

import { ScheduleView } from './scheduleView';

import { resetNavigation, router } from '@game/__tests__/mocks/nextNavigation';
import { regularSeason, scheduleGame, scheduleTeam } from '@game/__tests__/mocks/scheduleGames';

vi.mock('next/navigation', () => import('@game/__tests__/mocks/nextNavigation'));

const createSeason = vi.fn();
vi.mock('@game/server/actions/season/createSeason', () => ({ createSeason: () => createSeason() }));

const packers = scheduleTeam('team-gb', 'Packers');
const bears = scheduleTeam('team-chi', 'Bears');
const lions = scheduleTeam('team-det', 'Lions');
const vikings = scheduleTeam('team-min', 'Vikings');

beforeEach(() => {
  vi.clearAllMocks();
  resetNavigation();
  vi.spyOn(console, 'error').mockImplementation(() => {});
  createSeason.mockResolvedValue({ ok: true, data: { seasonId: 'season-new' } });
});

afterEach(() => {
  vi.unstubAllEnvs();
});

describe('the week the page read', () => {
  it("shows the player's game first, then the rest of the week", () => {
    render(
      <ScheduleView
        season={regularSeason}
        selectedWeek={3}
        games={[scheduleGame('g1', lions, vikings), scheduleGame('g2', packers, bears)]}
        teamId="team-gb"
      />
    );

    const yourGame = screen.getByTestId('your-game');
    expect(within(yourGame).getByText('Your game · Week 3')).toBeInTheDocument();
    expect(within(yourGame).getByText('Packers')).toBeInTheDocument();
    expect(within(yourGame).getByText('Bears')).toBeInTheDocument();
    expect(screen.getByText('Other games')).toBeInTheDocument();
    expect(screen.getAllByTestId('game-card')).toHaveLength(1);
    expect(yourGame.compareDocumentPosition(screen.getByText('Other games'))).toBe(
      Node.DOCUMENT_POSITION_FOLLOWING
    );
  });

  it('names the playoff round instead of the week', () => {
    render(
      <ScheduleView
        season={{ ...regularSeason, status: 'playoffs', currentWeek: 19 }}
        selectedWeek={19}
        games={[scheduleGame('g1', packers, bears, 19)]}
        teamId="team-gb"
      />
    );

    expect(screen.getByText('Your game · Wild Card round')).toBeInTheDocument();
  });

  it('treats the Super Bowl as the current week once the season is over', () => {
    render(
      <ScheduleView
        season={{ ...regularSeason, status: 'completed', currentWeek: 23 }}
        selectedWeek={22}
        games={[scheduleGame('g1', packers, bears, 22)]}
        teamId="team-gb"
      />
    );

    expect(screen.getByText('Current week')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /go to current week/i })).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'SB', pressed: true })).toHaveClass('bg-primary');
  });

  it('says so when the week has no games', () => {
    render(<ScheduleView season={regularSeason} selectedWeek={3} games={[]} teamId="team-gb" />);

    expect(screen.getByText('No Games Scheduled')).toBeInTheDocument();
  });

  it('reads another week through the address', async () => {
    const user = userEvent.setup();
    render(<ScheduleView season={regularSeason} selectedWeek={5} games={[]} teamId="team-gb" />);

    await user.click(screen.getByRole('button', { name: /Go to current week/ }));

    expect(router.push).toHaveBeenCalledWith('/play/schedule?week=3', { scroll: false });
  });
});

describe('no season yet', () => {
  it('starts a season through the action', async () => {
    const user = userEvent.setup();
    render(<ScheduleView season={null} selectedWeek={1} games={[]} />);

    await user.click(screen.getByRole('button', { name: /Start New Season/i }));

    await waitFor(() => expect(createSeason).toHaveBeenCalledOnce());
  });

  it('leaves the create card in place when the action refuses', async () => {
    createSeason.mockResolvedValue({ ok: false, error: 'failed' });
    const user = userEvent.setup();
    render(<ScheduleView season={null} selectedWeek={1} games={[]} />);

    await user.click(screen.getByRole('button', { name: /Start New Season/i }));

    await waitFor(() => {
      expect(screen.getByRole('button', { name: /Start New Season/i })).toBeEnabled();
    });
  });

  it('does not throw out of the click handler when the action fails', async () => {
    createSeason.mockRejectedValue(new Error('offline'));
    const user = userEvent.setup();
    render(<ScheduleView season={null} selectedWeek={1} games={[]} />);

    await expect(
      user.click(screen.getByRole('button', { name: /Start New Season/i }))
    ).resolves.not.toThrow();
  });

  it('offers no way to start one in production, where the action is refused', () => {
    vi.stubEnv('NODE_ENV', 'production');

    render(<ScheduleView season={null} selectedWeek={1} games={[]} />);

    expect(screen.getByText('No Active Season')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Start New Season/i })).not.toBeInTheDocument();
  });
});

describe('upcoming season', () => {
  it('offers to generate the schedule instead of creating a season', () => {
    render(
      <ScheduleView season={{ ...regularSeason, status: 'upcoming' }} selectedWeek={1} games={[]} />
    );

    expect(screen.getByRole('button', { name: /Generate Schedule/i })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Start New Season/i })).not.toBeInTheDocument();
  });
});
