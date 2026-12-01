import { act, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { ForgotPasswordScreen } from './forgotPasswordScreen';

import { forgetTurnstile, turnstile } from '@game/__tests__/mocks/turnstile';

vi.mock('@marsidev/react-turnstile', () => import('@game/__tests__/mocks/turnstile'));
const captchaEnv = vi.hoisted(() => ({ turnstileSiteKey: undefined as string | undefined }));
vi.mock('@game/lib/env', async (original) => ({
  env: Object.assign(captchaEnv, (await original<typeof import('@game/lib/env')>()).env, {
    turnstileSiteKey: undefined,
  }),
}));
vi.mock('@/lib/analytics/trackEvent', () => ({ trackEvent: vi.fn() }));

const SENT =
  'Se houver uma conta com esse e-mail, o link para escolher uma nova senha está a caminho. Abra o link neste navegador.';

const requestPasswordReset = vi.fn();
vi.mock('@game/lib/passwordReset/passwordReset', () => ({
  requestPasswordReset: (...args: unknown[]) => requestPasswordReset(...args),
}));

beforeEach(() => {
  forgetTurnstile();
  captchaEnv.turnstileSiteKey = undefined;
  requestPasswordReset.mockReset().mockResolvedValue({ error: null });
});

describe('the forgot password screen', () => {
  it('sends the link and says so the same way for any email', async () => {
    render(<ForgotPasswordScreen />);

    await userEvent.type(screen.getByLabelText('E-mail'), 'coach@example.test');
    await userEvent.click(screen.getByRole('button', { name: 'Enviar link' }));

    expect(requestPasswordReset).toHaveBeenCalledWith('coach@example.test', undefined);
    expect(await screen.findByText(SENT)).toBeInTheDocument();
  });

  it('asks for the email before sending anything', async () => {
    render(<ForgotPasswordScreen />);

    await userEvent.click(screen.getByRole('button', { name: 'Enviar link' }));

    expect(screen.getByRole('alert')).toHaveTextContent('Informe seu e-mail.');
    expect(requestPasswordReset).not.toHaveBeenCalled();
  });

  it("shows the Portuguese text for Supabase's code, never its message", async () => {
    requestPasswordReset.mockResolvedValue({
      error: { code: 'over_email_send_rate_limit', message: 'Email rate limit exceeded' },
    });
    render(<ForgotPasswordScreen />);

    await userEvent.type(screen.getByLabelText('E-mail'), 'coach@example.test');
    await userEvent.click(screen.getByRole('button', { name: 'Enviar link' }));

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Enviamos muitos e-mails agora há pouco.'
    );
    expect(screen.queryByText('Email rate limit exceeded')).not.toBeInTheDocument();
  });

  it('shows the general text and lets the player try again when the request throws', async () => {
    requestPasswordReset.mockRejectedValue(new TypeError('Failed to fetch'));
    render(<ForgotPasswordScreen />);

    await userEvent.type(screen.getByLabelText('E-mail'), 'coach@example.test');
    await userEvent.click(screen.getByRole('button', { name: 'Enviar link' }));

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Não foi possível concluir agora. Tente de novo em instantes.'
    );
    expect(screen.getByRole('button', { name: 'Enviar link' })).toBeEnabled();
  });
});

describe('with CAPTCHA switched on', () => {
  beforeEach(() => {
    captchaEnv.turnstileSiteKey = '1x00000000000000000000AA';
  });

  it('sends nothing until the check is done', async () => {
    render(<ForgotPasswordScreen />);

    await userEvent.type(screen.getByLabelText('E-mail'), 'coach@example.test');
    await userEvent.click(screen.getByRole('button', { name: 'Enviar link' }));

    expect(screen.getByRole('alert')).toHaveTextContent('Confirme que você não é um robô.');
    expect(requestPasswordReset).not.toHaveBeenCalled();
  });

  it("sends the check's token and starts a fresh check after the answer", async () => {
    requestPasswordReset.mockResolvedValue({
      error: { code: 'over_email_send_rate_limit', message: 'Email rate limit exceeded' },
    });
    render(<ForgotPasswordScreen />);

    act(() => turnstile.props?.onSuccess?.('token-1'));
    await userEvent.type(screen.getByLabelText('E-mail'), 'coach@example.test');
    await userEvent.click(screen.getByRole('button', { name: 'Enviar link' }));

    await waitFor(() =>
      expect(requestPasswordReset).toHaveBeenCalledWith('coach@example.test', 'token-1')
    );
    await waitFor(() => expect(turnstile.mounted).toHaveBeenCalledTimes(2));
  });
});
