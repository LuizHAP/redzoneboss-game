import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { ResetPasswordScreen } from './resetPasswordScreen';

vi.mock('@/lib/analytics/trackEvent', () => ({ trackEvent: vi.fn() }));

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
  await userEvent.type(screen.getByLabelText('Nova senha'), password);
  await userEvent.type(screen.getByLabelText('Confirmar senha'), confirmation);
  await userEvent.click(screen.getByRole('button', { name: 'Salvar senha' }));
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

    expect(screen.getByRole('alert')).toHaveTextContent('As senhas não são iguais.');
    expect(setNewPassword).not.toHaveBeenCalled();
  });

  it('offers a new link when this one signed nobody in', () => {
    auth.user = null;

    render(<ResetPasswordScreen />);

    expect(
      screen.getByText('Este link expirou ou foi aberto em outro navegador. Peça um novo.')
    ).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Enviar um novo link' })).toHaveAttribute(
      'href',
      '/play/forgot-password'
    );
  });

  it("shows the Portuguese text for Supabase's code, never its message", async () => {
    setNewPassword.mockResolvedValue({
      error: { code: 'same_password', message: 'New password should be different' },
    });
    render(<ResetPasswordScreen />);

    await choose('secret12');

    expect(screen.getByRole('alert')).toHaveTextContent(
      'A nova senha precisa ser diferente da atual.'
    );
    expect(loadPage).not.toHaveBeenCalled();
  });

  it('shows the general text and lets the player try again when saving throws', async () => {
    setNewPassword.mockRejectedValue(new TypeError('Failed to fetch'));
    render(<ResetPasswordScreen />);

    await choose('secret12');

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Não foi possível concluir agora. Tente de novo em instantes.'
    );
    expect(screen.getByRole('button', { name: 'Salvar senha' })).toBeEnabled();
    expect(loadPage).not.toHaveBeenCalled();
  });
});
