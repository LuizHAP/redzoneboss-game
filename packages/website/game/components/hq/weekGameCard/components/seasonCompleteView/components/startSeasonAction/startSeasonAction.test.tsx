import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { StartSeasonAction } from './startSeasonAction';

const startNextSeason = vi.fn();
vi.mock('@game/server/actions/season/startNextSeason', () => ({
  startNextSeason: () => startNextSeason(),
}));

const leaving = [
  { playerId: 'p1', name: 'Marcus Bell', position: 'CB', overall: 74, age: 27, salary: 2_100_000 },
  { playerId: 'p2', name: 'Noah Pike', position: 'WR', overall: 68, age: 31, salary: 1_180_000 },
];

beforeEach(() => {
  startNextSeason.mockReset();
  startNextSeason.mockResolvedValue({ ok: true, data: { seasonId: 's', year: 2027 } });
});

describe('starting the next season', () => {
  it('starts at once when no contract is left to renew', async () => {
    render(<StartSeasonAction year={2027} leaving={[]} />);

    await userEvent.click(screen.getByTestId('start-season-button'));

    await waitFor(() => expect(startNextSeason).toHaveBeenCalledTimes(1));
    expect(screen.queryByTestId('players-leave-dialog')).not.toBeInTheDocument();
  });

  it('names the players who will leave and starts only after the coach confirms', async () => {
    render(<StartSeasonAction year={2027} leaving={leaving} />);

    await userEvent.click(screen.getByTestId('start-season-button'));

    expect(screen.getByText('2 players will leave')).toBeInTheDocument();
    expect(screen.getByText('Marcus Bell')).toBeInTheDocument();
    expect(screen.getByText('CB · 74 · age 27')).toBeInTheDocument();
    expect(screen.getByText('Noah Pike')).toBeInTheDocument();
    expect(startNextSeason).not.toHaveBeenCalled();
    expect(screen.getByRole('link', { name: 'Back to renewals' })).toHaveAttribute(
      'href',
      '/play/renewals'
    );
    await userEvent.click(screen.getByRole('button', { name: 'Start the 2027 season' }));
    await waitFor(() => expect(startNextSeason).toHaveBeenCalledTimes(1));
  });
});
