import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { ReleaseDialog } from './releaseDialog';

import type { Player } from '@game/lib/roster/types';

const releasePlayer = vi.fn();
vi.mock('@game/server/actions/releasePlayer', () => ({
  releasePlayer: (input: unknown) => releasePlayer(input),
}));

const player: Player = {
  id: 'p6',
  firstName: 'Tyrod',
  lastName: 'Taylor',
  position: 'QB',
  number: 6,
  age: 37,
  height: 73,
  weight: 215,
  college: 'Virginia Tech',
  experience: 15,
  overallRating: 75,
  salary: 2_850_000,
  contractYears: 1,
  status: 'active',
  isStarter: false,
  depthChartPosition: 2,
};
const payroll = { payroll: 276_800_000, salaryCap: 301_100_000, salaryFloor: 253_050_000 };
const onClose = vi.fn();

function renderDialog(overrides: Partial<Parameters<typeof ReleaseDialog>[0]> = {}) {
  return render(
    <ReleaseDialog
      player={player}
      payroll={payroll}
      rosterCount={82}
      onClose={onClose}
      {...overrides}
    />
  );
}

beforeEach(() => {
  vi.clearAllMocks();
});

describe('the release confirmation', () => {
  it('names the player and his contract', () => {
    renderDialog();

    expect(screen.getByText('Release Tyrod Taylor?')).toBeInTheDocument();
    expect(screen.getByText('QB · age 37 · OVR 75 · $2.85M for 1 more year')).toBeInTheDocument();
  });

  it('shows the cap space gained, the payroll and the roster before and after', () => {
    renderDialog();

    const dialog = screen.getByTestId('release-dialog');
    expect(within(dialog).getByRole('row', { name: /Cap space/ })).toHaveTextContent(
      '$24.30M$27.15M'
    );
    expect(within(dialog).getByRole('row', { name: /Payroll/ })).toHaveTextContent(
      '$276.80M$273.95M'
    );
    expect(within(dialog).getByRole('row', { name: /Roster/ })).toHaveTextContent(
      '82 players81 players'
    );
  });

  it('says he goes to free agency', () => {
    renderDialog();

    expect(
      screen.getByText('He goes to the free agency pool, where the other 31 teams can sign him.')
    ).toBeInTheDocument();
  });

  it('releases the player and closes', async () => {
    const user = userEvent.setup();
    releasePlayer.mockResolvedValue({ ok: true, data: { spaceGained: 2_850_000 } });
    renderDialog();

    await user.click(screen.getByRole('button', { name: 'Release player' }));

    await waitFor(() => expect(onClose).toHaveBeenCalledTimes(1));
    expect(releasePlayer).toHaveBeenCalledWith({ playerId: 'p6' });
  });

  it('stays open and shows why when the release is blocked', async () => {
    const user = userEvent.setup();
    releasePlayer.mockResolvedValue({
      ok: false,
      error: 'release_blocked',
      code: 'last_qb',
      message: 'He is your last quarterback. Sign another one before releasing him.',
    });
    renderDialog();

    await user.click(screen.getByRole('button', { name: 'Release player' }));

    expect(await screen.findByText(/He is your last quarterback/)).toBeInTheDocument();
    expect(onClose).not.toHaveBeenCalled();
  });

  it('closes on Cancel without releasing', async () => {
    const user = userEvent.setup();
    renderDialog();

    await user.click(screen.getByRole('button', { name: 'Cancel' }));

    expect(onClose).toHaveBeenCalled();
    expect(releasePlayer).not.toHaveBeenCalled();
  });

  it('leaves out the cap table when the payroll is not known', () => {
    renderDialog({ payroll: null });

    expect(screen.queryByRole('row', { name: /Cap space/ })).not.toBeInTheDocument();
  });

  it('renders nothing without a player', () => {
    renderDialog({ player: null });

    expect(screen.queryByTestId('release-dialog')).not.toBeInTheDocument();
  });
});
