import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { HqAdminTools } from './hqAdminTools';

import { resetNavigation, router } from '@game/__tests__/mocks/nextNavigation';
import { DevelopmentToolsProvider } from '@game/lib/developmentToolsProvider';

vi.mock('next/navigation', () => import('@game/__tests__/mocks/nextNavigation'));

const restartCareer = vi.fn();
const leaveTeam = vi.fn();
const resetSeason = vi.fn();
vi.mock('@game/server/actions/me/restartCareer', () => ({ restartCareer: () => restartCareer() }));
vi.mock('@game/server/actions/me/leaveTeam', () => ({ leaveTeam: () => leaveTeam() }));
vi.mock('@game/server/actions/season/resetSeason', () => ({
  resetSeason: () => resetSeason(),
}));

function renderPanel(isAdmin: boolean) {
  return render(
    <DevelopmentToolsProvider isAdmin={isAdmin} username="coachluiz">
      <HqAdminTools />
    </DevelopmentToolsProvider>
  );
}

const confirmWith = async (user: ReturnType<typeof userEvent.setup>, label: string) => {
  await user.type(screen.getByLabelText('Type your username to confirm'), 'coachluiz');
  await user.click(screen.getByRole('button', { name: label }));
};

beforeEach(() => {
  vi.clearAllMocks();
  resetNavigation();
  vi.stubEnv('NODE_ENV', 'production');
  for (const action of [restartCareer, leaveTeam, resetSeason]) {
    action.mockResolvedValue({ ok: true, data: null });
  }
});

afterEach(() => {
  vi.unstubAllEnvs();
});

describe('the admin tools on the Central', () => {
  it('shows nothing to a player who is not an admin', () => {
    renderPanel(false);

    expect(screen.queryByText('Admin tools')).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Restart from zero' })).not.toBeInTheDocument();
  });

  it('shows the three tools to an admin in production, with no Local only tag', () => {
    renderPanel(true);

    expect(screen.getByRole('heading', { name: 'Admin tools' })).toBeInTheDocument();
    for (const name of ['Restart from zero', 'Change Team', 'Reset Season']) {
      expect(screen.getByRole('button', { name })).toBeInTheDocument();
    }
    expect(screen.queryByText(/local only/i)).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Start season' })).not.toBeInTheDocument();
  });

  it('restarts after the username is typed and lands on team selection', async () => {
    const user = userEvent.setup();
    renderPanel(true);

    await user.click(screen.getByRole('button', { name: 'Restart from zero' }));
    expect(
      screen.getByRole('heading', { name: 'Restart your career from zero?' })
    ).toBeInTheDocument();
    await confirmWith(user, 'Delete my career');

    expect(restartCareer).toHaveBeenCalledTimes(1);
    expect(router.push).toHaveBeenCalledWith('/play/franchise?restarted=true');
    expect(router.refresh).not.toHaveBeenCalled();
  });

  it('changes team through its own dialog and lands on team selection', async () => {
    const user = userEvent.setup();
    renderPanel(true);

    await user.click(screen.getByRole('button', { name: 'Change Team' }));
    expect(screen.getByRole('heading', { name: 'Change team?' })).toBeInTheDocument();
    await confirmWith(user, 'Delete and change team');

    expect(leaveTeam).toHaveBeenCalledTimes(1);
    expect(router.push).toHaveBeenCalledWith('/play/franchise?restarted=true');
    expect(router.refresh).not.toHaveBeenCalled();
  });

  it('resets the season through its own dialog, then closes it and reads the page again', async () => {
    const user = userEvent.setup();
    renderPanel(true);

    await user.click(screen.getByRole('button', { name: 'Reset Season' }));
    expect(
      screen.getByRole('heading', { name: 'Start again with the same team?' })
    ).toBeInTheDocument();
    await confirmWith(user, 'Delete and start again');

    expect(resetSeason).toHaveBeenCalledTimes(1);
    expect(router.refresh).toHaveBeenCalledTimes(1);
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('keeps the dialog open when an action fails', async () => {
    const user = userEvent.setup();
    leaveTeam.mockResolvedValue({ ok: false, error: 'failed' });
    renderPanel(true);

    await user.click(screen.getByRole('button', { name: 'Change Team' }));
    await confirmWith(user, 'Delete and change team');

    expect(await screen.findByRole('alert')).toBeInTheDocument();
    expect(router.push).not.toHaveBeenCalled();
    expect(screen.getByRole('dialog')).toBeInTheDocument();
  });
});
