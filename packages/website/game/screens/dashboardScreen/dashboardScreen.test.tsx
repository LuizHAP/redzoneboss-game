import type { HubSnapshot } from '@endzone/shared/types/hub';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, it, expect, vi, beforeEach } from 'vitest';

import { DashboardScreen } from './dashboardScreen';

import { makeHubSnapshot, weekEightGame, weekSevenGame } from '@game/__tests__/mocks/hubSnapshot';
import { resetNavigation, router, setPathname } from '@game/__tests__/mocks/nextNavigation';
import { CareerHub } from '@game/lib/career/careerHub';
import { CareerProvider } from '@game/lib/career/careerProvider';

vi.mock('next/navigation', () => import('@game/__tests__/mocks/nextNavigation'));

const franchise = {
  selectedFranchise: { id: 'team-gb' },
  isLoading: false,
  clearFranchise: vi.fn(),
};
vi.mock('@game/lib/franchise', () => ({ useFranchise: () => franchise }));

const simulateGame = vi.fn();
const advanceWeek = vi.fn();
vi.mock('@game/server/actions/games/simulateGame', () => ({
  simulateGame: (input: unknown) => simulateGame(input),
}));
vi.mock('@game/server/actions/season/advanceWeek', () => ({
  advanceWeek: (input: unknown) => advanceWeek(input),
}));

function renderHq(snapshot: HubSnapshot) {
  return render(
    <CareerProvider>
      <CareerHub snapshot={snapshot} />
      <DashboardScreen />
    </CareerProvider>
  );
}

beforeEach(() => {
  vi.clearAllMocks();
  resetNavigation();
  setPathname('/play/dashboard');
  vi.spyOn(console, 'log').mockImplementation(() => {});
  vi.spyOn(console, 'error').mockImplementation(() => {});
  simulateGame.mockResolvedValue({ ok: true, data: { homeScore: 20, awayScore: 17 } });
  advanceWeek.mockResolvedValue({ ok: true, data: { currentWeek: 8 } });
});

describe("the week's game", () => {
  it('shows the matchup the page read and opens the game on Play', async () => {
    const user = userEvent.setup();
    renderHq(makeHubSnapshot());

    const card = await screen.findByTestId('week-game-card');
    expect(within(card).getByText('Saints')).toBeInTheDocument();
    await user.click(within(card).getByRole('button', { name: 'Play' }));

    expect(router.push).toHaveBeenCalledWith(`/play/game/${weekSevenGame.id}`);
  });

  it('reopens the game in progress on Resume', async () => {
    const user = userEvent.setup();
    const snapshot = makeHubSnapshot();
    renderHq({
      ...snapshot,
      weekCard: {
        ...snapshot.weekCard!,
        state: 'inProgress',
        game: { ...weekSevenGame, status: 'in_progress' },
      },
    });

    await user.click(await screen.findByRole('button', { name: 'Resume' }));

    expect(router.push).toHaveBeenCalledWith(`/play/game/${weekSevenGame.id}`);
  });

  it('links the blocks to their screens', async () => {
    renderHq(makeHubSnapshot());

    await screen.findByTestId('week-game-card');
    expect(screen.getByRole('link', { name: 'Roster' })).toHaveAttribute('href', '/play/roster');
    expect(screen.getByText('Lambeau Field')).toBeInTheDocument();
  });
});

describe('advancing the week', () => {
  const byeWeek: HubSnapshot = {
    ...makeHubSnapshot({
      weekCard: {
        state: 'weekDone',
        game: null,
        nextGame: weekEightGame,
        strength: null,
        offWeek: 'bye',
        advance: { week: 7, label: 'Advance to week 8' },
      },
    }),
    weekGames: [
      { ...weekSevenGame, id: 'x', status: 'scheduled' },
      { ...weekSevenGame, id: 'y', status: 'completed' },
    ],
  };

  it('plays the rest of the week from the games the page read, then closes the week', async () => {
    const user = userEvent.setup();
    renderHq(byeWeek);

    await user.click(await screen.findByTestId('hq-advance-button'));

    await waitFor(() => expect(advanceWeek).toHaveBeenCalledWith({ week: 7 }));
    expect(simulateGame.mock.calls).toEqual([[{ gameId: 'x' }]]);
  });

  it('advances once on a double press', async () => {
    simulateGame.mockImplementation(
      () => new Promise((resolve) => setTimeout(() => resolve({ ok: true, data: {} }), 50))
    );
    const user = userEvent.setup();
    renderHq(byeWeek);

    await user.dblClick(await screen.findByTestId('hq-advance-button'));

    await waitFor(() => expect(advanceWeek).toHaveBeenCalledOnce());
    expect(simulateGame).toHaveBeenCalledOnce();
  });

  it('says the week did not advance and keeps HQ usable', async () => {
    advanceWeek.mockResolvedValue({ ok: false, error: 'failed', message: 'Database down' });
    const user = userEvent.setup();
    renderHq(byeWeek);

    await user.click(await screen.findByTestId('hq-advance-button'));

    expect(await screen.findByText('The week did not advance.')).toBeInTheDocument();
    expect(screen.getByText('Database down')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Try again' })).toBeEnabled();
  });
});
