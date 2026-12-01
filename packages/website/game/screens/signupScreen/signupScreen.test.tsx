import { act, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, it, expect, vi, beforeEach } from 'vitest';

import { SignupScreen } from './signupScreen';

import { resetNavigation, router, setSearchParams } from '@game/__tests__/mocks/nextNavigation';
import { forgetTurnstile, turnstile } from '@game/__tests__/mocks/turnstile';

/**
 * Characterization tests for the signup route's already-authenticated redirect.
 *
 * Added alongside putting `void` in front of `navigate({ to: '/' })`. The redirect
 * target and the "render nothing" behavior must be unchanged, so every assertion here
 * holds identically before and after.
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

vi.mock('@/lib/analytics/trackEvent', () => ({ trackEvent: vi.fn() }));

const oauthButtons = vi.fn();
vi.mock('@game/components/auth/oauthButtons/oauthButtons', () => ({
  OAuthButtons: (props: unknown) => {
    oauthButtons(props);
    return null;
  },
}));

const auth = {
  signUp: vi.fn(),
  isLoading: false,
  error: null as { code?: string; message: string } | null,
  clearError: vi.fn(),
  isConfigured: true,
  user: null as { id: string } | null,
};

vi.mock('@game/lib/auth', () => ({
  useAuth: () => auth,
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
});

describe('already authenticated', () => {
  it('redirects to the game entry', () => {
    auth.user = { id: 'user-1' };

    render(<SignupScreen />);

    expect(loadPage).toHaveBeenCalledWith('/play');
  });

  it('renders nothing while redirecting', () => {
    auth.user = { id: 'user-1' };

    const { container } = render(<SignupScreen />);

    expect(container).toBeEmptyDOMElement();
  });

  it('goes to the game entry when the sign-up signs the player in', () => {
    const { rerender, container } = render(<SignupScreen />);

    auth.user = { id: 'user-1' };
    rerender(<SignupScreen />);

    expect(loadPage).toHaveBeenCalledWith('/play');
    expect(container).toBeEmptyDOMElement();
  });
});

describe('anonymous visitor', () => {
  it('shows the signup form without redirecting', () => {
    render(<SignupScreen />);

    expect(loadPage).not.toHaveBeenCalled();
    expect(router.replace).not.toHaveBeenCalled();
    expect(screen.getByLabelText('E-mail')).toBeInTheDocument();
  });

  // The database refuses an email off the invite list, and Supabase Auth says only this.
  it('tells an email with no invite why it cannot sign up', () => {
    auth.error = { code: 'unexpected_failure', message: 'Database error saving new user' };

    render(<SignupScreen />);

    expect(screen.getByRole('alert')).toHaveTextContent(
      'Este e-mail ainda não tem convite para o Redzone Boss.'
    );
    expect(screen.queryByText(/Database error/)).not.toBeInTheDocument();
  });

  it('renders the password and confirmation fields', () => {
    render(<SignupScreen />);

    expect(screen.getByLabelText('Senha')).toBeInTheDocument();
    expect(screen.getByLabelText('Confirmar senha')).toBeInTheDocument();
  });

  it("shows the Portuguese text for Supabase's code, never its message", () => {
    auth.error = { code: 'weak_password', message: 'Password is known to be weak' };

    render(<SignupScreen />);

    expect(screen.getByRole('alert')).toHaveTextContent('Essa senha é fraca.');
    expect(screen.queryByText(/known to be weak/)).not.toBeInTheDocument();
  });
});

describe('with CAPTCHA switched on', () => {
  beforeEach(() => {
    captchaEnv.turnstileSiteKey = '1x00000000000000000000AA';
    auth.signUp.mockResolvedValue({ error: null });
  });

  async function fill() {
    const user = userEvent.setup();
    await user.type(screen.getByLabelText('E-mail'), 'coach@example.com');
    await user.type(screen.getByLabelText('Senha'), 'secret123');
    await user.type(screen.getByLabelText('Confirmar senha'), 'secret123');
    await user.click(screen.getByRole('button', { name: 'Criar conta' }));
  }

  it('sends nothing until the check is done', async () => {
    render(<SignupScreen />);

    await fill();

    expect(screen.getByRole('alert')).toHaveTextContent('Confirme que você não é um robô.');
    expect(auth.signUp).not.toHaveBeenCalled();
  });

  it("sends the check's token and starts a fresh check after the answer", async () => {
    render(<SignupScreen />);

    act(() => turnstile.props?.onSuccess?.('token-1'));
    await fill();

    await waitFor(() =>
      expect(auth.signUp).toHaveBeenCalledWith(
        'coach@example.com',
        'secret123',
        undefined,
        'token-1'
      )
    );
    await waitFor(() => expect(turnstile.mounted).toHaveBeenCalledTimes(2));
  });
});

describe('a visitor sent here with a return address', () => {
  const JOIN = '/play/groups/join?code=K7M4QX9P';

  async function fillAndSubmit() {
    const user = userEvent.setup();
    await user.type(screen.getByLabelText('E-mail'), 'coach@example.com');
    await user.type(screen.getByLabelText('Senha'), 'secret123');
    await user.type(screen.getByLabelText('Confirmar senha'), 'secret123');
    await user.click(screen.getByRole('button', { name: 'Criar conta' }));
  }

  it('carries a return address under /play to the providers, the sign-in link and the sign-up', async () => {
    setSearchParams(`returnUrl=${encodeURIComponent(JOIN)}`);
    auth.signUp.mockResolvedValue({ error: null });

    render(<SignupScreen providers={['google']} />);
    await fillAndSubmit();

    expect(oauthButtons).toHaveBeenCalledWith(expect.objectContaining({ returnUrl: JOIN }));
    expect(screen.getByRole('link', { name: 'Entre' })).toHaveAttribute(
      'href',
      `/play/login?returnUrl=${encodeURIComponent(JOIN)}`
    );
    await waitFor(() =>
      expect(auth.signUp).toHaveBeenCalledWith('coach@example.com', 'secret123', JOIN, undefined)
    );
  });

  it('drops a return address outside /play', async () => {
    setSearchParams('returnUrl=https://evil.example.com');
    auth.signUp.mockResolvedValue({ error: null });

    render(<SignupScreen providers={['google']} />);
    await fillAndSubmit();

    expect(oauthButtons).toHaveBeenCalledWith(expect.objectContaining({ returnUrl: null }));
    expect(screen.getByRole('link', { name: 'Entre' })).toHaveAttribute('href', '/play/login');
    await waitFor(() =>
      expect(auth.signUp).toHaveBeenCalledWith(
        'coach@example.com',
        'secret123',
        undefined,
        undefined
      )
    );
  });

  it('goes to the return address when the sign-up signs the player in', () => {
    setSearchParams(`returnUrl=${encodeURIComponent(JOIN)}`);
    const { rerender } = render(<SignupScreen />);

    auth.user = { id: 'user-1' };
    rerender(<SignupScreen />);

    expect(loadPage).toHaveBeenCalledWith(JOIN);
  });
});
