import { act, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, it, expect, vi, beforeEach } from 'vitest';

import { LoginScreen } from './loginScreen';

import { resetNavigation, router, setSearchParams } from '@game/__tests__/mocks/nextNavigation';
import { forgetTurnstile, turnstile } from '@game/__tests__/mocks/turnstile';

/**
 * Characterization tests for the login route's redirect handling.
 *
 * Added alongside putting `void` in front of both `navigate({ to: getRedirectUrl() })`
 * calls. The redirect target — including the open-redirect guard that rejects anything
 * not starting with '/' — must be unchanged, so every assertion here holds identically
 * before and after.
 */

vi.mock('@marsidev/react-turnstile', () => import('@game/__tests__/mocks/turnstile'));
const captchaEnv = vi.hoisted(() => ({ turnstileSiteKey: undefined as string | undefined }));
vi.mock('@game/lib/env', async (original) => ({
  env: Object.assign(captchaEnv, (await original<typeof import('@game/lib/env')>()).env, {
    turnstileSiteKey: undefined,
  }),
}));
vi.mock('next/navigation', () => import('@game/__tests__/mocks/nextNavigation'));

const loadPage = vi.fn();
vi.mock('@game/navigation/loadPage', () => ({ loadPage: (url: string) => loadPage(url) }));

const auth = {
  signIn: vi.fn(),
  isLoading: false,
  error: null as { code?: string; message: string } | null,
  clearError: vi.fn(),
  isConfigured: true,
  user: null as { id: string } | null,
};

vi.mock('@game/lib/auth', () => ({
  useAuth: () => auth,
}));

const trackEvent = vi.fn();
vi.mock('@/lib/analytics/trackEvent', () => ({
  trackEvent: (...args: unknown[]) => trackEvent(...args),
}));

const recordSignIn = vi.fn().mockResolvedValue({ ok: true, data: null });
vi.mock('@game/server/actions/me/recordSignIn', () => ({
  recordSignIn: () => recordSignIn(),
}));

beforeEach(() => {
  vi.clearAllMocks();
  forgetTurnstile();
  captchaEnv.turnstileSiteKey = undefined;
  resetNavigation();
  auth.user = null;
  auth.error = null;
  auth.isLoading = false;
  auth.isConfigured = true;
  auth.signIn.mockResolvedValue({ error: null });
  window.history.replaceState(null, '', '/play/login');
});

describe('redirect when already authenticated', () => {
  it('goes to the game entry by default', () => {
    auth.user = { id: 'user-1' };

    render(<LoginScreen />);

    expect(loadPage).toHaveBeenCalledWith('/play');
  });

  it('honors an internal returnUrl', () => {
    auth.user = { id: 'user-1' };
    setSearchParams('returnUrl=/play/roster');

    render(<LoginScreen />);

    expect(loadPage).toHaveBeenCalledWith('/play/roster');
  });

  it('refuses an external returnUrl and falls back to the game entry', () => {
    auth.user = { id: 'user-1' };
    setSearchParams('returnUrl=https://evil.example.com');

    render(<LoginScreen />);

    expect(loadPage).toHaveBeenCalledWith('/play');
  });

  it('renders nothing while redirecting', () => {
    auth.user = { id: 'user-1' };

    const { container } = render(<LoginScreen />);

    expect(container).toBeEmptyDOMElement();
  });

  it('redirects when the session arrives while the form is open', () => {
    setSearchParams('returnUrl=/play/roster');
    const { rerender, container } = render(<LoginScreen />);

    auth.user = { id: 'user-1' };
    rerender(<LoginScreen />);

    expect(loadPage).toHaveBeenCalledWith('/play/roster');
    expect(container).toBeEmptyDOMElement();
  });
});

describe('successful sign-in', () => {
  it('redirects to the resolved url after signIn succeeds', async () => {
    setSearchParams('returnUrl=/play/standings');
    const user = userEvent.setup();
    render(<LoginScreen />);

    await user.type(screen.getByLabelText('E-mail'), 'coach@example.com');
    await user.type(screen.getByLabelText('Senha'), 'secret123');
    await user.click(screen.getByRole('button', { name: 'Entrar' }));

    await waitFor(() => {
      expect(auth.signIn).toHaveBeenCalledWith('coach@example.com', 'secret123', undefined);
    });
    await waitFor(() => {
      expect(loadPage).toHaveBeenCalledWith('/play/standings');
    });
    expect(recordSignIn).toHaveBeenCalledOnce();
  });

  it('does not redirect when signIn returns an error', async () => {
    auth.signIn.mockResolvedValue({
      error: { code: 'invalid_credentials', message: 'Invalid login credentials' },
    });
    const user = userEvent.setup();
    render(<LoginScreen />);

    await user.type(screen.getByLabelText('E-mail'), 'coach@example.com');
    await user.type(screen.getByLabelText('Senha'), 'wrong');
    await user.click(screen.getByRole('button', { name: 'Entrar' }));

    await waitFor(() => {
      expect(auth.signIn).toHaveBeenCalled();
    });
    expect(recordSignIn).not.toHaveBeenCalled();
    expect(loadPage).not.toHaveBeenCalled();
    expect(router.replace).not.toHaveBeenCalled();
  });
});

describe('an error from Supabase', () => {
  it("shows the Portuguese text for its code, never Supabase's message", () => {
    auth.error = { code: 'invalid_credentials', message: 'Invalid login credentials' };

    render(<LoginScreen />);

    expect(screen.getByRole('alert')).toHaveTextContent('E-mail ou senha incorretos.');
    expect(screen.queryByText('Invalid login credentials')).not.toBeInTheDocument();
  });

  it('shows the general text for a code it does not know', () => {
    auth.error = { code: 'brand_new_code', message: 'Something new' };

    render(<LoginScreen />);

    expect(screen.getByRole('alert')).toHaveTextContent(
      'Não foi possível concluir agora. Tente de novo em instantes.'
    );
  });
});

describe('a player who forgot the password', () => {
  it('finds the way to a new one under the password field', () => {
    render(<LoginScreen />);

    expect(screen.getByRole('link', { name: 'Esqueceu a senha?' })).toHaveAttribute(
      'href',
      '/play/forgot-password'
    );
  });
});

describe('a player back from a sign-in provider', () => {
  it('reads that their email has no invite when the account was refused', () => {
    setSearchParams('oauthError=no_invite');

    render(<LoginScreen />);

    expect(
      screen.getByText(
        'Este e-mail ainda não tem convite para o Redzone Boss. Cadastre-se com o e-mail que recebeu o convite.'
      )
    ).toBeInTheDocument();
  });

  it("is told about Apple's Hide My Email when Apple's address had no invite", () => {
    setSearchParams('oauthError=no_invite_apple');

    render(<LoginScreen />);

    expect(screen.getByText(/escolha Compartilhar meu e-mail/)).toBeInTheDocument();
  });

  it('reads that the sign-in was cancelled, or that it failed', () => {
    setSearchParams('oauthError=cancelled');
    const { unmount } = render(<LoginScreen />);
    expect(screen.getByText(/A entrada foi cancelada/)).toBeInTheDocument();
    unmount();

    setSearchParams('oauthError=failed');
    render(<LoginScreen />);
    expect(screen.getByText(/A entrada não foi concluída/)).toBeInTheDocument();
  });

  it('ignores an error code it does not know', () => {
    setSearchParams('oauthError=whatever');

    render(<LoginScreen />);

    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });
});

describe('the sign-in provider buttons', () => {
  it('shows the providers switched on in /admin/flags above the email form', () => {
    render(<LoginScreen providers={['google', 'discord']} />);

    expect(screen.getByRole('button', { name: 'Continuar com Google' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Continuar com Discord' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Continuar com Apple' })).not.toBeInTheDocument();
  });

  it('shows none while every provider is off', () => {
    render(<LoginScreen />);

    expect(screen.queryByRole('button', { name: /Continuar com/ })).not.toBeInTheDocument();
  });
});

describe('with CAPTCHA switched on', () => {
  beforeEach(() => {
    captchaEnv.turnstileSiteKey = '1x00000000000000000000AA';
  });

  it('sends nothing until the check is done', async () => {
    const user = userEvent.setup();
    render(<LoginScreen />);

    await user.type(screen.getByLabelText('E-mail'), 'coach@example.com');
    await user.type(screen.getByLabelText('Senha'), 'secret123');
    await user.click(screen.getByRole('button', { name: 'Entrar' }));

    expect(screen.getByRole('alert')).toHaveTextContent('Confirme que você não é um robô.');
    expect(auth.signIn).not.toHaveBeenCalled();
  });

  it("sends the check's token and starts a fresh check after the answer", async () => {
    auth.signIn.mockResolvedValue({ error: { code: 'invalid_credentials', message: 'x' } });
    const user = userEvent.setup();
    render(<LoginScreen />);

    act(() => turnstile.props?.onSuccess?.('token-1'));
    await user.type(screen.getByLabelText('E-mail'), 'coach@example.com');
    await user.type(screen.getByLabelText('Senha'), 'secret123');
    await user.click(screen.getByRole('button', { name: 'Entrar' }));

    await waitFor(() =>
      expect(auth.signIn).toHaveBeenCalledWith('coach@example.com', 'secret123', 'token-1')
    );
    await waitFor(() => expect(turnstile.mounted).toHaveBeenCalledTimes(2));
  });
});

describe('the link to sign up', () => {
  it('keeps a return address under /play', () => {
    setSearchParams('returnUrl=/play/groups/join?code=K7M4QX9P');

    render(<LoginScreen />);

    expect(screen.getByRole('link', { name: 'Cadastre-se' })).toHaveAttribute(
      'href',
      `/play/signup?returnUrl=${encodeURIComponent('/play/groups/join?code=K7M4QX9P')}`
    );
  });

  it('drops a return address outside /play', () => {
    setSearchParams('returnUrl=https://evil.example.com');

    render(<LoginScreen />);

    expect(screen.getByRole('link', { name: 'Cadastre-se' })).toHaveAttribute(
      'href',
      '/play/signup'
    );
  });
});
