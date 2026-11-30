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

  it("offers What's new after Profile, linking to the About anchor and counting the click", async () => {
    render(<AccountMenu username="coach_green" />);
    await userEvent.click(screen.getByTestId('account-menu'));

    const items = screen.getAllByRole('menuitem').map((item) => item.textContent);
    expect(items.indexOf("What's new")).toBeGreaterThan(items.indexOf('Profile'));
    const link = screen.getByRole('menuitem', { name: "What's new" });
    expect(link).toHaveAttribute('href', '/play/about#whats-new');

    link.addEventListener('click', (event) => event.preventDefault());
    await userEvent.click(link);

    expect(trackEvent).toHaveBeenCalledWith('feature_used', { feature: 'header.whats_new_link' });
  });

  it("lists Profile, Help, What's new, Ideias and Sign Out, Help linking to Help and counting the click", async () => {
    render(<AccountMenu username="coach_green" />);
    await userEvent.click(screen.getByTestId('account-menu'));

    expect(screen.getAllByRole('menuitem').map((item) => item.textContent)).toEqual([
      'Profile',
      'Help',
      "What's new",
      'Ideias',
      'Sign Out',
    ]);
    const link = screen.getByRole('menuitem', { name: 'Help' });
    expect(link).toHaveAttribute('href', '/play/help');

    link.addEventListener('click', (event) => event.preventDefault());
    await userEvent.click(link);

    expect(trackEvent).toHaveBeenCalledWith('feature_used', { feature: 'header.help_link' });
  });

  it("offers Ideias between What's new and Sign Out, linking to the board and counting the click", async () => {
    render(<AccountMenu username="coach_green" />);
    await userEvent.click(screen.getByTestId('account-menu'));

    const items = screen.getAllByRole('menuitem').map((item) => item.textContent);
    expect(items.indexOf('Ideias')).toBe(items.indexOf("What's new") + 1);
    expect(items.indexOf('Ideias')).toBe(
      items.findIndex((text) => /Sign Out/.test(text ?? '')) - 1
    );
    const link = screen.getByRole('menuitem', { name: 'Ideias' });
    expect(link).toHaveAttribute('href', '/play/ideas');

    link.addEventListener('click', (event) => event.preventDefault());
    await userEvent.click(link);

    expect(trackEvent).toHaveBeenCalledWith('feature_used', { feature: 'header.ideas_link' });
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
