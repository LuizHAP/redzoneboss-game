import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { OAuthButtons } from './oauthButtons';

const signInWithProvider = vi.fn();

vi.mock('@game/lib/oauth/signInWithProvider', () => ({
  signInWithProvider: (...args: unknown[]) => signInWithProvider(...args),
}));

beforeEach(() => {
  signInWithProvider.mockReset().mockResolvedValue({ error: null });
});

describe('OAuthButtons', () => {
  it('offers only the providers the environment enables', () => {
    render(<OAuthButtons returnUrl={null} providers={['google', 'discord']} />);

    expect(screen.getByRole('button', { name: 'Continue with Google' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Continue with Discord' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Continue with Apple' })).not.toBeInTheDocument();
  });

  it('shows nothing, not even the divider, when no provider is enabled', () => {
    const { container } = render(<OAuthButtons returnUrl={null} providers={[]} />);

    expect(container).toBeEmptyDOMElement();
  });

  it('leaves for the provider with the game page to come back to', () => {
    render(<OAuthButtons returnUrl="/play/roster" providers={['apple']} />);

    fireEvent.click(screen.getByRole('button', { name: 'Continue with Apple' }));

    expect(signInWithProvider).toHaveBeenCalledWith('apple', '/play/roster');
    expect(screen.getByRole('button', { name: 'Continue with Apple' })).toBeDisabled();
  });

  it('says why a provider could not start, and lets the player try again', async () => {
    signInWithProvider.mockResolvedValue({ error: 'provider is not enabled' });
    render(<OAuthButtons returnUrl={null} providers={['google']} />);

    fireEvent.click(screen.getByRole('button', { name: 'Continue with Google' }));

    expect(await screen.findByText('provider is not enabled')).toBeInTheDocument();
    await waitFor(() =>
      expect(screen.getByRole('button', { name: 'Continue with Google' })).toBeEnabled()
    );
  });
});
