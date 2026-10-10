// @vitest-environment jsdom
import { render } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { EntryScreen } from './entryScreen';

const replace = vi.fn();
const push = vi.fn();
vi.mock('next/navigation', () => ({ useRouter: () => ({ replace, push }) }));

const auth = { user: null as { id: string } | null, isLoading: false };
vi.mock('@game/lib/auth', () => ({ useAuth: () => auth }));

const franchise = { hasSelectedFranchise: false, isLoading: false, isAuthenticated: false };
vi.mock('@game/lib/franchise', () => ({ useFranchise: () => franchise }));

function signedIn(withFranchise: boolean) {
  auth.user = { id: 'user-1' };
  franchise.isAuthenticated = true;
  franchise.hasSelectedFranchise = withFranchise;
}

beforeEach(() => {
  vi.clearAllMocks();
  auth.user = null;
  auth.isLoading = false;
  franchise.hasSelectedFranchise = false;
  franchise.isLoading = false;
  franchise.isAuthenticated = false;
});

describe('EntryScreen guards', () => {
  it('sends a visitor without a session to the sign-in', () => {
    render(<EntryScreen />);

    expect(replace).toHaveBeenCalledExactlyOnceWith('/jogar/login');
  });

  it('sends a session without a franchise to the franchise selection', () => {
    signedIn(false);

    render(<EntryScreen />);

    expect(replace).toHaveBeenCalledExactlyOnceWith('/jogar/franchise');
  });

  it('sends a session with a franchise to the Central', () => {
    signedIn(true);

    render(<EntryScreen />);

    expect(replace).toHaveBeenCalledExactlyOnceWith('/jogar/dashboard');
  });

  it('waits on the spinner while the session is read', () => {
    auth.isLoading = true;

    const { container } = render(<EntryScreen />);

    expect(replace).not.toHaveBeenCalled();
    expect(container.querySelector('.loading .animate-spin')).toBeInTheDocument();
  });

  it('waits while the franchise loads', () => {
    signedIn(true);
    franchise.isLoading = true;

    render(<EntryScreen />);

    expect(replace).not.toHaveBeenCalled();
  });

  it('waits until the franchise context has picked up the new session', () => {
    auth.user = { id: 'user-1' };

    render(<EntryScreen />);

    expect(replace).not.toHaveBeenCalled();
  });

  it('never pushes, so Back does not return to the entry', () => {
    signedIn(true);

    render(<EntryScreen />);

    expect(push).not.toHaveBeenCalled();
  });
});
