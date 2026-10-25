import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { UsernameScreen } from './usernameScreen';

const chooseUsername = vi.fn();
vi.mock('@game/server/actions/me/chooseUsername', () => ({
  chooseUsername: (...args: unknown[]) => chooseUsername(...args),
}));

const loadPage = vi.fn();
vi.mock('@game/navigation/loadPage', () => ({ loadPage: (url: string) => loadPage(url) }));

beforeEach(() => {
  vi.clearAllMocks();
  chooseUsername.mockResolvedValue({ ok: true, data: { username: 'Coach_99' } });
});

describe('UsernameScreen', () => {
  it('offers the name made from the email, ready to keep', () => {
    render(<UsernameScreen username="coach" returnUrl={null} />);

    expect(screen.getByRole('heading', { name: 'Choose your username' })).toBeInTheDocument();
    expect(screen.getByLabelText('Username')).toHaveValue('coach');
  });

  it('saves the chosen name and opens the game', async () => {
    const user = userEvent.setup();
    render(<UsernameScreen username="coach" returnUrl={null} />);

    await user.clear(screen.getByLabelText('Username'));
    await user.type(screen.getByLabelText('Username'), ' Coach_99 ');
    await user.click(screen.getByRole('button', { name: 'Continue' }));

    expect(chooseUsername).toHaveBeenCalledWith({ username: 'Coach_99' });
    await waitFor(() => expect(loadPage).toHaveBeenCalledWith('/play'));
  });

  it('goes back to the game page the player signed in from', async () => {
    const user = userEvent.setup();
    render(<UsernameScreen username="coach" returnUrl="/play/roster" />);

    await user.click(screen.getByRole('button', { name: 'Continue' }));

    await waitFor(() => expect(loadPage).toHaveBeenCalledWith('/play/roster'));
  });

  it('says why a name was refused and stays on the step', async () => {
    chooseUsername.mockResolvedValue({
      ok: false,
      error: 'invalid_input',
      message: "Username 'coach' is already taken",
    });
    const user = userEvent.setup();
    render(<UsernameScreen username="coach" returnUrl={null} />);

    await user.click(screen.getByRole('button', { name: 'Continue' }));

    expect(await screen.findByText("Username 'coach' is already taken")).toBeInTheDocument();
    expect(loadPage).not.toHaveBeenCalled();
    expect(screen.getByRole('button', { name: 'Continue' })).toBeEnabled();
  });
});
