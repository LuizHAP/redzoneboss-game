import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { ReactNode } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { GameHeader } from './gameHeader';

const signOut = vi.fn();
let user: { id: string } | null = null;
const isLoading = false;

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
    render(<GameHeader isAdmin={false} username={null} />);

    expect(screen.getByRole('link', { name: /redzone boss/i })).toHaveAttribute('href', '/play');
  });

  it("shows the site's wordmark instead of the old helmet logo", () => {
    render(<GameHeader isAdmin={false} username={null} />);

    const link = screen.getByRole('link', { name: /redzone boss/i });
    expect(link.querySelector('img')).toBeNull();
    expect(link).toHaveTextContent('REDZONEBOSS');
  });

  it('links an admin to /admin, and nobody else', () => {
    user = { id: 'user-1' };
    const { rerender } = render(<GameHeader isAdmin={false} username={null} />);
    expect(screen.queryByRole('link', { name: 'Admin' })).not.toBeInTheDocument();

    rerender(<GameHeader isAdmin username={null} />);
    expect(screen.getByRole('link', { name: 'Admin' })).toHaveAttribute('href', '/admin');
  });

  it('offers no account menu without a session', () => {
    render(<GameHeader isAdmin={false} username={null} />);

    expect(screen.queryByTestId('account-menu')).not.toBeInTheDocument();
  });

  it('shows the account menu with the username, in place of the Sign Out button', () => {
    user = { id: 'user-1' };
    render(<GameHeader isAdmin={false} username="coach_green" />);

    expect(screen.getByTestId('account-menu')).toHaveTextContent('coach_green');
    expect(screen.queryByTestId('logout-button')).not.toBeInTheDocument();
  });

  it('reaches Profile and Sign Out from the menu', async () => {
    user = { id: 'user-1' };
    render(<GameHeader isAdmin={false} username="coach_green" />);

    await userEvent.click(screen.getByTestId('account-menu'));

    expect(screen.getByRole('menuitem', { name: 'Profile' })).toHaveAttribute(
      'href',
      '/play/profile'
    );
    expect(screen.getByTestId('logout-button')).toBeInTheDocument();
  });
});
