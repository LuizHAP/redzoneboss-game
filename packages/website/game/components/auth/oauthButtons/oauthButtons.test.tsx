import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { OAuthButtons } from './oauthButtons';

const signInWithProvider = vi.fn();
const trackEvent = vi.fn();

vi.mock('@game/lib/oauth/signInWithProvider', () => ({
  signInWithProvider: (...args: unknown[]) => signInWithProvider(...args),
}));
vi.mock('@/lib/analytics/trackEvent', () => ({
  trackEvent: (...args: unknown[]) => trackEvent(...args),
}));

beforeEach(() => {
  trackEvent.mockClear();
  signInWithProvider.mockReset().mockResolvedValue({ error: null });
});

describe('OAuthButtons', () => {
  it('offers only the providers the environment enables', () => {
    render(<OAuthButtons returnUrl={null} providers={['google', 'discord']} screen="login" />);

    expect(screen.getByRole('button', { name: 'Continuar com Google' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Continuar com Discord' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Continuar com Apple' })).not.toBeInTheDocument();
    expect(screen.getByText('ou')).toBeInTheDocument();
  });

  it('shows nothing, not even the divider, when no provider is enabled', () => {
    const { container } = render(<OAuthButtons returnUrl={null} providers={[]} screen="login" />);

    expect(container).toBeEmptyDOMElement();
  });

  it('leaves for the provider with the game page to come back to', () => {
    render(<OAuthButtons returnUrl="/play/roster" providers={['apple']} screen="login" />);

    fireEvent.click(screen.getByRole('button', { name: 'Continuar com Apple' }));

    expect(signInWithProvider).toHaveBeenCalledWith('apple', '/play/roster');
    expect(screen.getByRole('button', { name: 'Continuar com Apple' })).toBeDisabled();
  });

  it("says why a provider could not start in Portuguese, never in Supabase's words", async () => {
    signInWithProvider.mockResolvedValue({
      error: { code: 'provider_disabled', message: 'provider is not enabled' },
    });
    render(<OAuthButtons returnUrl={null} providers={['google']} screen="signup" />);

    fireEvent.click(screen.getByRole('button', { name: 'Continuar com Google' }));

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Essa forma de entrar está desligada no momento. Use seu e-mail e senha.'
    );
    expect(screen.queryByText('provider is not enabled')).not.toBeInTheDocument();
    await waitFor(() =>
      expect(trackEvent).toHaveBeenCalledWith('auth_error_shown', {
        screen: 'signup',
        code: 'provider_disabled',
      })
    );
    await waitFor(() =>
      expect(screen.getByRole('button', { name: 'Continuar com Google' })).toBeEnabled()
    );
  });
});
