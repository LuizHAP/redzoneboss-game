import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { AdminSidebar } from './adminSidebar';

import { resetNavigation, setPathname } from '@game/__tests__/mocks/nextNavigation';

vi.mock('next/navigation', () => import('@game/__tests__/mocks/nextNavigation'));

const signOut = vi.fn().mockResolvedValue({ error: null });
vi.mock('@/lib/supabase/client', () => ({ createClient: () => ({ auth: { signOut } }) }));

const ADMIN = { name: 'Luiz', email: 'owner@example.com' };

describe('the admin sidebar', () => {
  afterEach(() => {
    resetNavigation();
    vi.unstubAllGlobals();
  });

  it('marks Convites as the current page and shows the active invites', () => {
    setPathname('/admin/invites/new');
    render(<AdminSidebar inviteCount={8} ideaCount={0} admin={ADMIN} />);

    const invites = screen.getByRole('link', { name: /Convites/ });
    expect(invites).toHaveAttribute('aria-current', 'page');
    expect(invites).toHaveTextContent('8');
    expect(screen.getByRole('link', { name: 'Abrir o jogo' })).toHaveAttribute('href', '/play');
    expect(screen.getByText('owner@example.com')).toBeInTheDocument();
  });

  it('marks Feature flags as the current page on the flags screen', () => {
    setPathname('/admin/flags');
    render(<AdminSidebar inviteCount={8} ideaCount={0} admin={ADMIN} />);

    expect(screen.getByRole('link', { name: 'Feature flags' })).toHaveAttribute(
      'aria-current',
      'page'
    );
    expect(screen.getByRole('link', { name: /Convites/ })).not.toHaveAttribute('aria-current');
  });

  it('marks Parceiros as the current page anywhere in the partner area', () => {
    setPathname('/admin/partners/import');
    render(<AdminSidebar inviteCount={8} ideaCount={0} admin={ADMIN} />);

    expect(screen.getByRole('link', { name: 'Parceiros' })).toHaveAttribute('aria-current', 'page');
    expect(screen.getByRole('link', { name: 'Parceiros' })).toHaveAttribute(
      'href',
      '/admin/partners'
    );
  });

  it('shows Ideias with the pending count and marks it on the ideas pages only', () => {
    setPathname('/admin/ideas');
    const { unmount } = render(<AdminSidebar inviteCount={8} ideaCount={4} admin={ADMIN} />);

    const ideas = screen.getByRole('link', { name: /Ideias/ });
    expect(ideas).toHaveAttribute('href', '/admin/ideas');
    expect(ideas).toHaveAttribute('aria-current', 'page');
    expect(ideas).toHaveTextContent('4');
    expect(screen.getByRole('link', { name: /Convites/ })).not.toHaveAttribute('aria-current');
    unmount();

    setPathname('/admin/invites');
    render(<AdminSidebar inviteCount={8} ideaCount={4} admin={ADMIN} />);

    expect(screen.getByRole('link', { name: /Ideias/ })).not.toHaveAttribute('aria-current');
    expect(screen.getByRole('link', { name: /Convites/ })).toHaveAttribute('aria-current', 'page');
  });

  it('signs out and lands on the site', async () => {
    const assign = vi.fn();
    vi.stubGlobal('location', { ...window.location, assign });
    render(<AdminSidebar inviteCount={0} ideaCount={0} admin={ADMIN} />);

    await userEvent.setup().click(screen.getByRole('button', { name: 'Sair' }));

    expect(signOut).toHaveBeenCalled();
    expect(assign).toHaveBeenCalledWith('/');
  });
});
