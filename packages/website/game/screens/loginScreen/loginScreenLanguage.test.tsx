import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { LoginScreen } from './loginScreen';

import { resetNavigation, setSearchParams } from '@game/__tests__/mocks/nextNavigation';
import { textsOutsideCopy } from '@game/__tests__/utils/textsOutsideCopy';

vi.mock('next/navigation', () => import('@game/__tests__/mocks/nextNavigation'));
vi.mock('@game/navigation/loadPage', () => ({ loadPage: vi.fn() }));
vi.mock('@marsidev/react-turnstile', () => import('@game/__tests__/mocks/turnstile'));
const captchaEnv = vi.hoisted(() => ({ turnstileSiteKey: undefined as string | undefined }));
vi.mock('@game/lib/env', async (original) => ({
  env: Object.assign(captchaEnv, (await original<typeof import('@game/lib/env')>()).env, {
    turnstileSiteKey: undefined,
  }),
}));
vi.mock('@/lib/analytics/trackEvent', () => ({ trackEvent: vi.fn() }));
vi.mock('@game/server/actions/me/recordSignIn', () => ({ recordSignIn: vi.fn() }));
const signInWithProvider = vi.fn();
vi.mock('@game/lib/oauth/signInWithProvider', () => ({
  signInWithProvider: (...args: unknown[]) => signInWithProvider(...args),
}));

const auth = {
  signIn: vi.fn(),
  isLoading: false,
  error: null as { code?: string; message: string } | null,
  clearError: vi.fn(),
  isConfigured: true,
  user: null,
};
vi.mock('@game/lib/auth', () => ({ useAuth: () => auth }));

beforeEach(() => {
  captchaEnv.turnstileSiteKey = undefined;
  vi.clearAllMocks();
  resetNavigation();
  auth.error = null;
  auth.isLoading = false;
  auth.isConfigured = true;
  auth.signIn.mockResolvedValue({ error: null });
  signInWithProvider.mockResolvedValue({ error: null });
  window.history.replaceState(null, '', '/play/login');
});

async function submit(email = '', password = '') {
  const user = userEvent.setup();
  if (email !== '') await user.type(screen.getByTestId('login-email'), email);
  if (password !== '') await user.type(screen.getByTestId('login-password'), password);
  await user.click(screen.getByTestId('login-submit'));
  await screen.findByRole('alert');
}

describe('the sign-in screen speaks only Portuguese', () => {
  it('in the form', () => {
    const { container } = render(<LoginScreen />);

    expect(textsOutsideCopy(container)).toEqual([]);
  });

  it('while signing in', () => {
    auth.isLoading = true;
    const { container } = render(<LoginScreen />);

    expect(textsOutsideCopy(container)).toEqual([]);
  });

  it('with no email', async () => {
    const { container } = render(<LoginScreen />);
    await submit();

    expect(textsOutsideCopy(container)).toEqual([]);
  });

  it('with no password', async () => {
    const { container } = render(<LoginScreen />);
    await submit('coach@example.com');

    expect(textsOutsideCopy(container)).toEqual([]);
  });

  it.each([
    ['invalid_credentials', 'Invalid login credentials'],
    ['email_not_confirmed', 'Email not confirmed'],
    ['over_request_rate_limit', 'Request rate limit reached'],
    ['brand_new_code', 'Something Supabase never said before'],
  ])('when Supabase answers %s', (code, message) => {
    auth.error = { code, message };
    const { container } = render(<LoginScreen />);

    expect(screen.getByRole('alert')).toBeInTheDocument();
    expect(textsOutsideCopy(container)).toEqual([]);
  });

  it.each(['no_invite', 'no_invite_apple', 'cancelled', 'failed'])(
    'back from a provider with %s',
    (code) => {
      setSearchParams(`oauthError=${code}`);
      const { container } = render(<LoginScreen />);

      expect(screen.getByRole('alert')).toBeInTheDocument();
      expect(textsOutsideCopy(container)).toEqual([]);
    }
  );

  it('with the email confirmed', () => {
    setSearchParams('emailConfirmed=1');
    const { container } = render(<LoginScreen />);

    expect(textsOutsideCopy(container)).toEqual([]);
  });

  it.each(['otp_expired', 'some_other_link_error'])('with the link error %s', async (code) => {
    setSearchParams(`linkError=${code}`);
    const { container } = render(<LoginScreen />);
    await screen.findByRole('alert');

    expect(textsOutsideCopy(container)).toEqual([]);
  });

  it('with the provider buttons on', () => {
    const { container } = render(<LoginScreen providers={['google', 'apple', 'discord']} />);

    expect(screen.getAllByRole('button')).toHaveLength(4);
    expect(textsOutsideCopy(container)).toEqual([]);
  });

  it('when a provider could not start', async () => {
    signInWithProvider.mockResolvedValue({
      error: {
        code: 'provider_disabled',
        message: 'Unsupported provider: provider is not enabled',
      },
    });
    const { container } = render(<LoginScreen providers={['google']} />);
    await userEvent.setup().click(screen.getByTestId('oauth-google'));
    await waitFor(() => expect(screen.getByRole('alert')).toBeInTheDocument());

    expect(textsOutsideCopy(container)).toEqual([]);
  });

  it('with CAPTCHA on and the check not done', async () => {
    captchaEnv.turnstileSiteKey = '1x00000000000000000000AA';
    const { container } = render(<LoginScreen />);
    await submit('coach@example.com', 'secret123');

    expect(screen.getByTestId('turnstile')).toBeInTheDocument();
    expect(textsOutsideCopy(container)).toEqual([]);
  });

  it('when sign-in is not set up here', () => {
    auth.isConfigured = false;
    const { container } = render(<LoginScreen />);

    expect(textsOutsideCopy(container)).toEqual([]);
  });
});
