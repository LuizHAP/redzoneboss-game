import { render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { GameSessionGuard } from './gameSessionGuard';

const replace = vi.fn();
let pathname = '/play/roster';
let search = '';
let auth: { user: { id: string } | null; isLoading: boolean; isConfigured: boolean } = {
  user: null,
  isLoading: false,
  isConfigured: true,
};

vi.mock('next/navigation', () => ({
  usePathname: () => pathname,
  useRouter: () => ({ replace, push: vi.fn() }),
  useSearchParams: () => new URLSearchParams(search),
}));

vi.mock('@game/lib/auth', () => ({
  useAuth: () => auth,
}));

describe('GameSessionGuard', () => {
  beforeEach(() => {
    replace.mockReset();
    pathname = '/play/roster';
    search = '';
    auth = { user: null, isLoading: false, isConfigured: true };
  });

  it.each([
    '/play',
    '/play/login',
    '/play/signup',
    '/play/forgot-password',
    '/play/reset-password',
    '/play/franchise',
    '/play/profile',
  ])('lets a visitor without a session reach %s, which decides on its own', (path) => {
    pathname = path;
    render(<GameSessionGuard>screen</GameSessionGuard>);

    expect(screen.getByText('screen')).toBeInTheDocument();
    expect(replace).not.toHaveBeenCalled();
  });

  it('sends a visitor without a session to sign in, coming back to the screen asked for', () => {
    search = 'tab=games';
    render(<GameSessionGuard>screen</GameSessionGuard>);

    expect(screen.queryByText('screen')).not.toBeInTheDocument();
    expect(replace).toHaveBeenCalledWith(
      `/play/login?returnUrl=${encodeURIComponent('/play/roster?tab=games')}`
    );
  });

  it('shows the screen to a signed-in player', () => {
    auth = { ...auth, user: { id: 'user-1' } };
    render(<GameSessionGuard>screen</GameSessionGuard>);

    expect(screen.getByText('screen')).toBeInTheDocument();
    expect(replace).not.toHaveBeenCalled();
  });
});
