import { render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { LoginScreen } from './loginScreen';

import { resetNavigation, setSearchParams } from '@game/__tests__/mocks/nextNavigation';

vi.mock('next/navigation', () => import('@game/__tests__/mocks/nextNavigation'));
vi.mock('@game/navigation/loadPage', () => ({ loadPage: vi.fn() }));
vi.mock('@game/server/actions/me/recordSignIn', () => ({ recordSignIn: vi.fn() }));
vi.mock('@game/lib/auth', () => ({
  useAuth: () => ({
    signIn: vi.fn(),
    isLoading: false,
    error: null,
    clearError: vi.fn(),
    isConfigured: true,
    user: null,
  }),
}));
const trackEvent = vi.fn();
vi.mock('@/lib/analytics/trackEvent', () => ({
  trackEvent: (...args: unknown[]) => trackEvent(...args),
}));

beforeEach(() => {
  trackEvent.mockClear();
  resetNavigation();
  window.history.replaceState(null, '', '/play/login');
});

describe('a player back from a link in an email', () => {
  const EXPIRED =
    'Este link expirou ou já foi usado. Entre com seu e-mail e senha ou peça um novo link.';

  it('reads that the email is confirmed when the link opened in another browser', () => {
    setSearchParams('emailConfirmed=1');

    render(<LoginScreen />);

    expect(
      screen.getByText('E-mail confirmado. Entre com seu e-mail e senha para começar.')
    ).toBeInTheDocument();
  });

  it('reads that the link expired, and the error is recorded', async () => {
    setSearchParams('linkError=otp_expired');

    render(<LoginScreen />);

    expect(await screen.findByRole('alert')).toHaveTextContent(EXPIRED);
    await waitFor(() =>
      expect(trackEvent).toHaveBeenCalledWith('auth_error_shown', {
        screen: 'login',
        code: 'otp_expired',
      })
    );
  });

  it("reads Supabase's error from the address's fragment", async () => {
    window.history.replaceState(
      null,
      '',
      '/play/login#error=access_denied&error_code=otp_expired&error_description=Email+link+is+invalid'
    );

    render(<LoginScreen />);

    expect(await screen.findByRole('alert')).toHaveTextContent(EXPIRED);
    expect(screen.queryByText(/Email link is invalid/)).not.toBeInTheDocument();
    await waitFor(() =>
      expect(trackEvent).toHaveBeenCalledWith('auth_error_shown', {
        screen: 'login',
        code: 'otp_expired',
      })
    );
  });
});
