import type { WatchedGameLine, WatchedRound } from '@endzone/league/services/watchGame/types';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { WatchRoundScreen } from './watchRoundScreen';

import { hubTeams } from '@game/__tests__/mocks/hubSnapshot';
import { resetNavigation, router } from '@game/__tests__/mocks/nextNavigation';
import type { UseRoundClockResult } from '@game/hooks/useRoundClock/types';
import type { UseSimulateRestResult } from '@game/hooks/useSimulateRest/types';

vi.mock('next/navigation', () => import('@game/__tests__/mocks/nextNavigation'));

let clock: UseRoundClockResult;
let rest: UseSimulateRestResult;
vi.mock('@game/hooks/useRoundClock/useRoundClock', () => ({ useRoundClock: () => clock }));
vi.mock('@game/hooks/useSimulateRest/useSimulateRest', () => ({ useSimulateRest: () => rest }));

const line = (id: string, home: string, away: string, over: Partial<WatchedGameLine> = {}) => ({
  id,
  home: hubTeams[home]!,
  away: hubTeams[away]!,
  homeScore: 0,
  awayScore: 0,
  quarter: 1,
  timeRemaining: '15:00',
  possession: null,
  status: 'in_progress' as const,
  ...over,
});

function round(over: Partial<WatchedRound> = {}): WatchedRound {
  return {
    week: 18,
    playoffRound: 'wild_card',
    revealedUntil: 900,
    endsAt: 3600,
    games: [
      line('g1', 'GB', 'NO', {
        homeScore: 14,
        awayScore: 7,
        quarter: 2,
        timeRemaining: '7:30',
        possession: 'away',
      }),
      line('g2', 'DET', 'CHI', { homeScore: 3, quarter: 2, timeRemaining: '7:41' }),
    ],
    scoring: [],
    complete: false,
    ...over,
  };
}

function renderScreen(simulateRest = true) {
  return render(<WatchRoundScreen week={18} totalWeeks={17} simulateRest={simulateRest} />);
}

beforeEach(() => {
  resetNavigation();
  clock = {
    round: round(),
    feed: [
      {
        gameId: 'g1',
        team: 'home',
        kind: 'touchdown',
        quarter: 2,
        time: '7:30',
        description: 'J. Love 12 yd pass to C. Watson, TOUCHDOWN',
      },
      {
        gameId: 'g2',
        team: 'home',
        kind: 'field_goal',
        quarter: 1,
        time: '2:10',
        description: 'J. Bates 44 yd field goal is GOOD',
      },
    ],
    closed: null,
    speed: 1,
    setSpeed: vi.fn(),
    paused: false,
    setPaused: vi.fn(),
    failure: null,
    retry: vi.fn(),
    skipToEnd: vi.fn(),
    skipping: false,
    watchNextRound: vi.fn(),
    openingNext: false,
    justScored: [],
  };
  rest = {
    simulateRest: vi.fn(),
    retry: vi.fn(),
    isSimulating: false,
    progress: '',
    failure: null,
  };
});

describe('the round screen', () => {
  it('shows every game with its score, clock and who has the ball', () => {
    renderScreen();

    const first = screen.getByTestId('round-game-g1');
    expect(first).toHaveTextContent('GB');
    expect(first).toHaveTextContent('14');
    expect(first).toHaveTextContent('NO');
    expect(first).toHaveTextContent('Q2 7:30');
    expect(within(first).getByLabelText('NO has the ball')).toBeInTheDocument();
    expect(screen.getByTestId('round-game-g2')).toHaveTextContent('Q2 7:41');
    expect(screen.getByRole('heading', { name: 'Wild Card round' })).toBeInTheDocument();
  });

  it('flags the game that just scored, but not every game when the round is skipped to its end', () => {
    const touchdown = {
      gameId: 'g1',
      team: 'home' as const,
      kind: 'touchdown' as const,
      quarter: 2,
      time: '7:30',
      description: 'TD',
    };
    clock.round = round({ scoring: [touchdown] });
    clock.justScored = ['g1'];
    const { unmount } = renderScreen();
    expect(screen.getByTestId('round-game-g1').className).toContain('border-amber-500');
    expect(screen.getByTestId('round-game-g2').className).not.toContain('border-amber-500');
    unmount();

    clock.round = round({ scoring: [touchdown], complete: true });
    renderScreen();
    expect(screen.getByTestId('round-game-g1').className).not.toContain('border-amber-500');
  });

  // A tick landing while the game's page opens moves the game past the snap it opened on.
  it('stops the round clock as it opens a game of the round on its own broadcast', async () => {
    const user = userEvent.setup();
    renderScreen();

    const link = screen.getByRole('link', { name: 'NO at GB: watch the game' });
    expect(link).toHaveAttribute('href', '/play/watch/g1');
    await user.click(link);
    expect(clock.setPaused).toHaveBeenCalledWith(true);
  });

  it('keeps the round running when a game opens in a new tab', async () => {
    const user = userEvent.setup();
    renderScreen();
    const link = screen.getByRole('link', { name: 'NO at GB: watch the game' });

    await user.keyboard('{Meta>}');
    await user.click(link);
    await user.keyboard('{/Meta}{Control>}');
    await user.click(link);
    await user.keyboard('{/Control}');
    await user.pointer({ keys: '[MouseMiddle]', target: link });

    expect(clock.setPaused).not.toHaveBeenCalled();
  });

  it('marks a finished game final', () => {
    clock.round = round({
      games: [line('g1', 'GB', 'NO', { status: 'completed', homeScore: 24, awayScore: 21 })],
    });
    renderScreen();

    expect(screen.getByTestId('round-game-g1')).toHaveTextContent('Final');
  });

  it('lists the scores newest first, with the team, the kind and the play', () => {
    renderScreen();

    const entries = within(screen.getByRole('list', { name: 'Scoring plays' })).getAllByRole(
      'listitem'
    );
    expect(entries[0]).toHaveTextContent('TD');
    expect(entries[0]).toHaveTextContent('GB');
    expect(entries[0]).toHaveTextContent('Q2 7:30');
    expect(entries[0]).toHaveTextContent('J. Love 12 yd pass to C. Watson, TOUCHDOWN');
    expect(entries[1]).toHaveTextContent('FG');
  });

  it('names an overtime score OT, as the game rows do', () => {
    clock.feed = [
      {
        gameId: 'g1',
        team: 'home',
        kind: 'field_goal',
        quarter: 5,
        time: '3:12',
        description: 'Walk-off field goal',
      },
    ];
    renderScreen();

    const entry = within(screen.getByRole('list', { name: 'Scoring plays' })).getByRole('listitem');
    expect(entry).toHaveTextContent('OT 3:12');
  });

  it('pauses, changes the speed, skips to the end and simulates the rest', async () => {
    const user = userEvent.setup();
    renderScreen();

    await user.click(screen.getByRole('button', { name: 'Pause' }));
    await user.click(screen.getByRole('button', { name: '×2' }));
    await user.click(screen.getByRole('button', { name: 'Skip to end' }));
    await user.click(screen.getByRole('button', { name: 'Simulate the rest' }));

    expect(clock.setPaused).toHaveBeenCalledWith(true);
    expect(clock.setSpeed).toHaveBeenCalledWith(2);
    expect(clock.skipToEnd).toHaveBeenCalledOnce();
    expect(rest.simulateRest).toHaveBeenCalledWith(18);
  });

  it.each([
    ['a skip to the end is on its way', () => (clock.skipping = true)],
    ['simulating the rest stopped half-way', () => (rest.failure = 'Database down')],
  ])('holds the round controls while %s', (_, arrange) => {
    arrange();
    renderScreen();

    for (const name of ['Pause', '×2', 'Skip to end', 'Simulate the rest']) {
      expect(screen.getByRole('button', { name })).toBeDisabled();
    }
  });

  // The advance moves the season past the round, and a tick for it would be refused.
  it('stops the round clock before simulating the rest', async () => {
    const user = userEvent.setup();
    renderScreen();

    await user.click(screen.getByRole('button', { name: 'Simulate the rest' }));

    expect(clock.setPaused).toHaveBeenCalledWith(true);
    expect(rest.simulateRest).toHaveBeenCalledWith(18);
  });

  it('offers no simulating to the 1 seed watching from its bye', () => {
    renderScreen(false);

    expect(screen.queryByRole('button', { name: 'Simulate the rest' })).not.toBeInTheDocument();
  });

  it('offers the next round, the rest and the Central when the round ends', async () => {
    const user = userEvent.setup();
    clock.round = round({ complete: true });
    renderScreen();

    await user.click(screen.getByRole('button', { name: 'Watch the Divisional round' }));
    await user.click(screen.getByRole('button', { name: 'Back to the Central' }));

    expect(clock.watchNextRound).toHaveBeenCalledOnce();
    expect(router.push).toHaveBeenCalledWith('/play/dashboard');
    expect(screen.getByRole('button', { name: 'Simulate the rest' })).toBeInTheDocument();
  });

  it('holds the next round and the rest while the next round opens', () => {
    clock.round = round({ complete: true });
    clock.openingNext = true;
    renderScreen();

    expect(screen.getByRole('button', { name: 'Watch the Divisional round' })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Simulate the rest' })).toBeDisabled();
  });

  // The season may be past this round: only the failure's retry goes on, from where it stopped.
  it('holds the next round and the rest at the round end while simulating stopped half-way', async () => {
    const user = userEvent.setup();
    clock.round = round({ complete: true });
    rest.failure = 'Database down';
    renderScreen();

    expect(screen.getByRole('button', { name: 'Watch the Divisional round' })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Simulate the rest' })).toBeDisabled();
    await user.click(within(screen.getByRole('alert')).getByRole('button', { name: 'Try again' }));
    expect(rest.retry).toHaveBeenCalledOnce();
    expect(rest.simulateRest).not.toHaveBeenCalled();
  });

  it('flags no game for the scores a reopened round already had', () => {
    clock.round = round({
      scoring: [
        {
          gameId: 'g1',
          team: 'home',
          kind: 'touchdown',
          quarter: 2,
          time: '7:30',
          description: 'TD',
        },
      ],
    });
    renderScreen();

    expect(screen.getByTestId('round-game-g1').className).not.toContain('border-amber-500');
  });

  it('ends the Super Bowl on the champion, with no next round', () => {
    clock.round = round({ complete: true, playoffRound: 'super_bowl', week: 21 });
    renderScreen();

    expect(screen.queryByRole('button', { name: /^Watch the/ })).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'See the champion' })).toBeInTheDocument();
  });

  it('sends the 1 seed back to the Central for its own game when its bye round ends', () => {
    clock.round = round({ complete: true });
    renderScreen(false);

    expect(screen.queryByRole('button', { name: /^Watch the/ })).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Back to the Central' })).toBeInTheDocument();
  });

  it('goes to the Central when there is nothing left to watch', () => {
    clock.round = null;
    clock.closed = { kind: 'seasonComplete' };
    renderScreen();

    expect(router.replace).toHaveBeenCalledWith('/play/dashboard');
  });

  it('says why a watch was refused', () => {
    clock.round = null;
    clock.closed = { kind: 'refused', message: 'Your team plays this round' };
    renderScreen();

    expect(screen.getByText('Your team plays this round')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Back to the Central' })).toBeInTheDocument();
  });

  it('pauses on a failure and tries again', async () => {
    const user = userEvent.setup();
    clock.failure = 'Database down';
    renderScreen();

    const alert = screen.getByRole('alert');
    expect(alert).toHaveTextContent('Database down');
    await user.click(within(alert).getByRole('button', { name: 'Try again' }));
    expect(clock.retry).toHaveBeenCalledOnce();
  });
});
