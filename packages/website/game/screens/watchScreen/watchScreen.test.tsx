import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import type { WatchScreenProps } from './types';
import { WatchScreen } from './watchScreen';

import { resetNavigation } from '@game/__tests__/mocks/nextNavigation';
import type { GameInitialization } from '@game/lib/gamePlay/types';

vi.mock('next/navigation', () => import('@game/__tests__/mocks/nextNavigation'));

const advanceWeek = vi.fn();
vi.mock('@game/server/actions/season/advanceWeek', () => ({
  advanceWeek: (input: unknown) => advanceWeek(input),
}));

// The real broadcast asks the server for the game's next snap while it is mounted.
vi.mock('@game/components/liveGameUi/liveGameBroadcast', () => ({
  LiveGameBroadcast: () => <div data-testid="spectator-broadcast" />,
}));

const team = { id: 'team-det', name: 'Lions', city: 'Detroit', abbreviation: 'DET' };

function renderScreen() {
  const props = {
    gameId: 'g1',
    homeTeam: team,
    awayTeam: { ...team, id: 'team-chi', name: 'Bears', city: 'Chicago', abbreviation: 'CHI' },
    stadium: { name: 'Ford Field' },
    userTeamId: null,
    initialization: { currentWeek: 18 } as GameInitialization,
    playoffRound: 'wild_card',
    totalWeeks: 17,
    simulateRest: true,
  } as unknown as WatchScreenProps;
  return render(<WatchScreen {...props} />);
}

beforeEach(() => {
  vi.clearAllMocks();
  resetNavigation();
});

describe('simulating the rest from a watched game', () => {
  it('takes the broadcast down before the season moves past its round', async () => {
    advanceWeek.mockReturnValue(new Promise(() => {}));
    renderScreen();
    expect(screen.getByTestId('spectator-broadcast')).toBeInTheDocument();

    await userEvent.click(screen.getByRole('button', { name: 'Simulate the rest' }));

    expect(advanceWeek).toHaveBeenCalledWith({ week: 18, via: 'simulate_rest' });
    expect(screen.queryByTestId('spectator-broadcast')).not.toBeInTheDocument();
  });

  it('keeps the broadcast down when the advance fails, since the season may be past its round', async () => {
    advanceWeek.mockResolvedValue({ ok: false, message: 'Database down' });
    renderScreen();

    await userEvent.click(screen.getByRole('button', { name: 'Simulate the rest' }));

    expect(await screen.findByRole('alert')).toHaveTextContent('Database down');
    expect(screen.queryByTestId('spectator-broadcast')).not.toBeInTheDocument();
  });

  it('goes on from the round that failed when pressed again, not from the opening week', async () => {
    advanceWeek
      .mockResolvedValueOnce({ ok: true, data: { currentWeek: 19, transition: 'round_scheduled' } })
      .mockResolvedValueOnce({ ok: false, message: 'Database down' })
      .mockReturnValue(new Promise(() => {}));
    renderScreen();

    await userEvent.click(screen.getByRole('button', { name: 'Simulate the rest' }));
    await screen.findByRole('alert');
    await userEvent.click(screen.getByRole('button', { name: 'Simulate the rest' }));

    expect(advanceWeek.mock.calls.map(([input]) => input)).toEqual([
      { week: 18, via: 'simulate_rest' },
      { week: 19, via: 'simulate_rest' },
      { week: 19, via: 'simulate_rest' },
    ]);
  });
});
