import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { EXPIRED_LINK_TEXT, ResetPasswordScreen } from './resetPasswordScreen';

const auth = { user: null as { id: string } | null, isLoading: false };
vi.mock('@game/lib/auth', () => ({ useAuth: () => auth }));

const setNewPassword = vi.fn();
vi.mock('@game/lib/passwordReset/passwordReset', () => ({
  setNewPassword: (password: string) => setNewPassword(password),
}));

const loadPage = vi.fn();
vi.mock('@game/navigation/loadPage', () => ({ loadPage: (url: string) => loadPage(url) }));

beforeEach(() => {
  auth.user = { id: 'player-1' };
  auth.isLoading = false;
  setNewPassword.mockReset().mockResolvedValue({ error: null });
  loadPage.mockReset();
});

async function choose(password: string, confirmation = password) {
  await userEvent.type(screen.getByLabelText('New Password'), password);
  await userEvent.type(screen.getByLabelText('Confirm Password'), confirmation);
  await userEvent.click(screen.getByRole('button', { name: 'Save Password' }));
}

describe('the reset password screen', () => {
  it('saves the new password and goes into the game', async () => {
    render(<ResetPasswordScreen />);

    await choose('secret12');

    expect(setNewPassword).toHaveBeenCalledWith('secret12');
    expect(loadPage).toHaveBeenCalledWith('/play');
  });

  it('asks for the same password twice', async () => {
    render(<ResetPasswordScreen />);

    await choose('secret12', 'secret13');

    expect(screen.getByRole('alert')).toHaveTextContent('Passwords do not match');
    expect(setNewPassword).not.toHaveBeenCalled();
  });

  it('offers a new link when this one signed nobody in', () => {
    auth.user = null;

    render(<ResetPasswordScreen />);

    expect(screen.getByText(EXPIRED_LINK_TEXT)).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Send a new link' })).toHaveAttribute(
      'href',
      '/play/forgot-password'
    );
  });
});
