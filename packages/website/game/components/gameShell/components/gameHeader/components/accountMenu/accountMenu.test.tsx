import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { ReactNode } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { AccountMenu } from './accountMenu';

const signOut = vi.fn();
let isLoading = false;
const trackEvent = vi.fn();

vi.mock('@game/lib/auth', () => ({ useAuth: () => ({ isLoading, signOut }) }));
vi.mock('@/lib/analytics/trackEvent', () => ({
  trackEvent: (...args: unknown[]) => trackEvent(...args),
}));
vi.mock('next/link', () => ({
  default: ({ href, children, ...rest }: { href: string; children: ReactNode }) => (
    <a href={href} {...rest}>
      {children}
    </a>
  ),
}));

const assign = vi.fn();

beforeEach(() => {
  isLoading = false;
  signOut.mockReset();
  trackEvent.mockReset();
  assign.mockReset();
  Object.defineProperty(window, 'location', {
    configurable: true,
    value: { ...window.location, assign },
  });
});

describe('AccountMenu', () => {
  it('shows the username on the trigger and nothing else until it opens', () => {
    render(<AccountMenu username="coach_green" />);

    expect(screen.getByRole('button', { name: /coach_green/ })).toBeInTheDocument();
    expect(screen.queryByRole('menuitem')).not.toBeInTheDocument();
  });

  it('reads Account when the username is not loaded', () => {
    render(<AccountMenu username={null} />);

    expect(screen.getByRole('button', { name: /Account/ })).toBeInTheDocument();
  });

  it('offers the Profile link and Sign Out once open', async () => {
    render(<AccountMenu username="coach_green" />);

    await userEvent.click(screen.getByTestId('account-menu'));

    expect(screen.getByRole('menuitem', { name: 'Profile' })).toHaveAttribute(
      'href',
      '/play/profile'
    );
    expect(screen.getByRole('menuitem', { name: /Sign Out/ })).toBeInTheDocument();
    expect(trackEvent).toHaveBeenCalledWith('feature_used', { feature: 'header.account_menu' });
  });

  it('closes on Escape', async () => {
    render(<AccountMenu username="coach_green" />);
    await userEvent.click(screen.getByTestId('account-menu'));

    await userEvent.keyboard('{Escape}');

    expect(screen.queryByRole('menuitem')).not.toBeInTheDocument();
  });

  it('signs out and lands on the site home page', async () => {
    signOut.mockResolvedValue({ error: null });
    render(<AccountMenu username="coach_green" />);
    await userEvent.click(screen.getByTestId('account-menu'));

    await userEvent.click(screen.getByTestId('logout-button'));

    await waitFor(() => expect(assign).toHaveBeenCalledWith('/'));
    expect(trackEvent).toHaveBeenCalledWith('feature_used', { feature: 'header.sign_out' });
  });

  it('stays on the screen when signing out fails', async () => {
    signOut.mockResolvedValue({ error: new Error('network') });
    render(<AccountMenu username="coach_green" />);
    await userEvent.click(screen.getByTestId('account-menu'));

    await userEvent.click(screen.getByTestId('logout-button'));

    await waitFor(() => expect(signOut).toHaveBeenCalledTimes(1));
    expect(assign).not.toHaveBeenCalled();
  });

  it('disables Sign Out while the session is busy', async () => {
    isLoading = true;
    render(<AccountMenu username="coach_green" />);
    await userEvent.click(screen.getByTestId('account-menu'));

    expect(screen.getByTestId('logout-button')).toHaveAttribute('data-disabled');
    expect(screen.getByText('Signing out...')).toBeInTheDocument();
  });
});
