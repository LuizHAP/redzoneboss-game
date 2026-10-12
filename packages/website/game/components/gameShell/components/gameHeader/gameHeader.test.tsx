import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { ReactNode } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { GameHeader } from './gameHeader';

const signOut = vi.fn();
let user: { id: string } | null = null;
let isLoading = false;

vi.mock('@game/lib/auth', () => ({
  useAuth: () => ({ user, isLoading, signOut }),
}));

vi.mock('next/link', () => ({
  default: ({ href, children, ...rest }: { href: string; children: ReactNode }) => (
    <a href={href} {...rest}>
      {children}
    </a>
  ),
}));

describe('GameHeader', () => {
  const originalLocation = window.location;
  const assign = vi.fn();

  beforeEach(() => {
    user = null;
    isLoading = false;
    signOut.mockReset();
    assign.mockReset();
    Object.defineProperty(window, 'location', {
      configurable: true,
      value: { ...originalLocation, assign },
    });
  });

  afterEach(() => {
    Object.defineProperty(window, 'location', { configurable: true, value: originalLocation });
  });

  it('links the logo to the game entry', () => {
    render(<GameHeader />);

    expect(screen.getByRole('link', { name: /redzone boss/i })).toHaveAttribute('href', '/jogar');
  });

  it("shows the site's wordmark instead of the old helmet logo", () => {
    render(<GameHeader />);

    const link = screen.getByRole('link', { name: /redzone boss/i });
    expect(link.querySelector('img')).toBeNull();
    expect(link).toHaveTextContent('REDZONEBOSS');
  });

  it('offers no sign-out without a session', () => {
    render(<GameHeader />);

    expect(screen.queryByTestId('logout-button')).not.toBeInTheDocument();
  });

  it('signs out and lands on the site home page', async () => {
    user = { id: 'user-1' };
    signOut.mockResolvedValue({ error: null });
    render(<GameHeader />);

    await userEvent.click(screen.getByTestId('logout-button'));

    await waitFor(() => expect(assign).toHaveBeenCalledWith('/'));
    expect(signOut).toHaveBeenCalledTimes(1);
  });

  it('stays on the screen when signing out fails', async () => {
    user = { id: 'user-1' };
    signOut.mockResolvedValue({ error: new Error('network') });
    render(<GameHeader />);

    await userEvent.click(screen.getByTestId('logout-button'));

    await waitFor(() => expect(signOut).toHaveBeenCalledTimes(1));
    expect(assign).not.toHaveBeenCalled();
  });

  it('shows the signing-out state while the session is busy', () => {
    user = { id: 'user-1' };
    isLoading = true;
    render(<GameHeader />);

    expect(screen.getByTestId('logout-button')).toBeDisabled();
  });
});
