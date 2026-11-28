import type { HubSnapshot } from '@endzone/shared/types/hub';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, it, expect, vi, beforeEach } from 'vitest';

import { DashboardScreen } from './dashboardScreen';

import { makeSeasonResult } from '@game/__tests__/mocks/hubSeasonResult';
import { makeHubSnapshot, weekEightGame, weekSevenGame } from '@game/__tests__/mocks/hubSnapshot';
import { resetNavigation, router, setPathname } from '@game/__tests__/mocks/nextNavigation';
import { scheduleGame, scheduleTeam } from '@game/__tests__/mocks/scheduleGames';
import { CareerHub } from '@game/lib/career/careerHub';
import { CareerProvider } from '@game/lib/career/careerProvider';
import type { PlayoffBracketRead } from '@game/server/data/season/types';
import type { OwnSeasonCard } from '@game/server/data/seasonCard/types';

vi.mock('next/navigation', () => import('@game/__tests__/mocks/nextNavigation'));

const franchise = {
  selectedFranchise: { id: 'team-gb' },
  isLoading: false,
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
vi.mock('@game/server/actions/seasonCard/createSeasonCard', () => ({
  createSeasonCard: vi.fn(),
}));

function renderHq(
  snapshot: HubSnapshot,
  bracket: PlayoffBracketRead | null = null,
  seasonCard?: OwnSeasonCard | null
) {
  return render(
    <CareerProvider>
      <CareerHub snapshot={snapshot} />
      <DashboardScreen
        bracket={bracket}
        agenda={null}
        readId={crypto.randomUUID()}
        seasonCard={seasonCard}
      />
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
    await waitFor(() => expect(router.replace).toHaveBeenCalledWith('/play/dashboard?recap=7'));
  });

  it('advances once on a double press', async () => {
    // The flow stays pending until both presses are done: a timer would let a slow machine finish
    // the first advance before the second press, which then starts a legitimate second advance.
    let finishSimulation: () => void = () => {};
    simulateGame.mockImplementation(
      () =>
        new Promise((resolve) => {
          finishSimulation = () => resolve({ ok: true, data: {} });
        })
    );
    const user = userEvent.setup();
    renderHq(byeWeek);

    await user.dblClick(await screen.findByTestId('hq-advance-button'));
    await waitFor(() => expect(simulateGame).toHaveBeenCalled());
    finishSimulation();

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
    expect(router.replace).not.toHaveBeenCalled();
  });
});

describe('the recap of the week just closed', () => {
  const recap = {
    week: 6,
    playoffRound: null,
    teamGame: { ...weekSevenGame, week: 6, status: 'completed' as const },
    offReason: null,
    games: [],
    highlights: [],
  };

  it('opens over the Central and closes for good on Continue', async () => {
    const user = userEvent.setup();
    renderHq(makeHubSnapshot({ recap }));

    expect(await screen.findByRole('dialog', { name: 'Week 6 final' })).toBeInTheDocument();
    expect(screen.getByTestId('week-game-card')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Continue' }));

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('does not open without a recap', async () => {
    renderHq(makeHubSnapshot());

    await screen.findByTestId('week-game-card');
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });
});

describe('the season over', () => {
  const lions = { ...scheduleTeam('team-det', 'Lions'), conference: 'NFC' as const };
  const niners = { ...scheduleTeam('team-sf', 'Niners'), conference: 'NFC' as const };
  const bracket: PlayoffBracketRead = {
    wildCard: [],
    divisional: [],
    conference: [],
    superBowl: [
      {
        ...scheduleGame('sb', lions, niners, 21),
        status: 'completed',
        homeScore: 30,
        awayScore: 21,
      },
    ],
    seeds: { 'team-det': 1, 'team-sf': 2 },
    byes: [],
  };
  const completed = (): HubSnapshot => {
    const snapshot = makeHubSnapshot();
    return {
      ...snapshot,
      season: { ...snapshot.season!, status: 'completed', currentWeek: 22 },
      weekCard: {
        state: 'seasonComplete',
        game: null,
        nextGame: null,
        strength: null,
        offWeek: null,
        advance: null,
      },
      seasonResult: makeSeasonResult(false),
    };
  };

  it("shows the whole playoff bracket with every round's scores", async () => {
    renderHq(completed(), bracket);

    const grid = await screen.findByTestId('bracket-grid');
    expect(within(grid).getByText('30')).toBeInTheDocument();
    expect(within(grid).getByText('21')).toBeInTheDocument();
  });

  it('shows no bracket when the page read none', async () => {
    renderHq(completed());

    await screen.findByTestId('week-game-card');
    expect(screen.queryByTestId('bracket-grid')).not.toBeInTheDocument();
  });

  it("shows the season's card the page read in the week card", async () => {
    renderHq(completed(), null, { id: 'k3Vx9_aB-0zQwErTyUiq2L', year: 2026 });

    const card = await screen.findByTestId('week-game-card');
    expect(within(card).getByRole('img', { name: 'Your 2026 season card' })).toHaveAttribute(
      'src',
      '/card/k3Vx9_aB-0zQwErTyUiq2L/image/square'
    );
    expect(within(card).queryByRole('button', { name: 'Create card' })).not.toBeInTheDocument();
  });

  it('offers to create the card when the season has none', async () => {
    renderHq(completed(), null, null);

    const card = await screen.findByTestId('week-game-card');
    expect(within(card).getByRole('button', { name: 'Create card' })).toBeInTheDocument();
  });

  it('offers no card before the season is over', async () => {
    renderHq(makeHubSnapshot(), null, null);

    await screen.findByTestId('week-game-card');
    expect(screen.queryByRole('button', { name: 'Create card' })).not.toBeInTheDocument();
    expect(screen.queryByText('Share your season')).not.toBeInTheDocument();
  });
});
