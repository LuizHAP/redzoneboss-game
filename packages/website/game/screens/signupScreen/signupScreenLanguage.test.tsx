import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { SignupScreen } from './signupScreen';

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
vi.mock('@game/lib/oauth/signInWithProvider', () => ({ signInWithProvider: vi.fn() }));

const auth = {
  signUp: vi.fn(),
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
  auth.error = null;
  auth.isLoading = false;
  auth.isConfigured = true;
  auth.signUp.mockResolvedValue({ error: null });
});

async function fill(email: string, password: string, confirm: string) {
  const user = userEvent.setup();
  if (email !== '') await user.type(screen.getByTestId('signup-email'), email);
  if (password !== '') await user.type(screen.getByTestId('signup-password'), password);
  if (confirm !== '') await user.type(screen.getByTestId('signup-confirm-password'), confirm);
  await user.click(screen.getByTestId('signup-submit'));
  await screen.findByRole('alert');
}

describe('the sign-up screen speaks only Portuguese', () => {
  it('in the form', () => {
    const { container } = render(<SignupScreen />);

    expect(textsOutsideCopy(container)).toEqual([]);
  });

  it('while creating the account', () => {
    auth.isLoading = true;
    const { container } = render(<SignupScreen />);

    expect(textsOutsideCopy(container)).toEqual([]);
  });

  it.each([
    ['no email', '', '', ''],
    ['no password', 'coach@example.com', '', ''],
    ['a short password', 'coach@example.com', '123', '123'],
    ['two different passwords', 'coach@example.com', 'secret123', 'secret124'],
  ])('with %s', async (_, email, password, confirm) => {
    const { container } = render(<SignupScreen />);
    await fill(email, password, confirm);

    expect(textsOutsideCopy(container)).toEqual([]);
  });

  it('after the account was created', async () => {
    const { container } = render(<SignupScreen />);
    await fill('coach@example.com', 'secret123', 'secret123');

    expect(textsOutsideCopy(container)).toEqual([]);
  });

  it.each([
    ['weak_password', 'Password is known to be weak and easy to guess'],
    ['over_email_send_rate_limit', 'Email rate limit exceeded'],
    ['unexpected_failure', 'Database error saving new user'],
    ['brand_new_code', 'Something Supabase never said before'],
  ])('when Supabase answers %s', (code, message) => {
    auth.error = { code, message };
    const { container } = render(<SignupScreen />);

    expect(screen.getByRole('alert')).toBeInTheDocument();
    expect(textsOutsideCopy(container)).toEqual([]);
  });

  it('with the provider buttons on', () => {
    const { container } = render(<SignupScreen providers={['google', 'apple', 'discord']} />);

    expect(textsOutsideCopy(container)).toEqual([]);
  });

  it('with CAPTCHA on and the check not done', async () => {
    captchaEnv.turnstileSiteKey = '1x00000000000000000000AA';
    const { container } = render(<SignupScreen />);
    await fill('coach@example.com', 'secret123', 'secret123');

    expect(screen.getByTestId('turnstile')).toBeInTheDocument();
    expect(textsOutsideCopy(container)).toEqual([]);
  });

  it('when sign-up is not set up here', () => {
    auth.isConfigured = false;
    const { container } = render(<SignupScreen />);

    expect(textsOutsideCopy(container)).toEqual([]);
  });
});
