import { render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { CareerTabs } from './careerTabs';

import { resetNavigation, setPathname } from '@game/__tests__/mocks/nextNavigation';
import { gamePaths } from '@game/navigation/gamePaths';

vi.mock('next/navigation', () => import('@game/__tests__/mocks/nextNavigation'));

beforeEach(resetNavigation);

describe('CareerTabs', () => {
  it('ends with Grupos, linking to the groups list', () => {
    setPathname(gamePaths.dashboard);
    render(<CareerTabs showDraft showRenewals />);

    const links = screen.getAllByRole('link');
    expect(links.at(-1)).toHaveTextContent('Grupos');
    expect(links.at(-1)).toHaveAttribute('href', '/play/groups');
  });

  it.each([
    ['the list', gamePaths.groups],
    ['the create screen', gamePaths.groupsNew],
    ['the join screen', gamePaths.groupsJoin()],
    ['a group', '/play/groups/2f8c1d7e-0000-4000-8000-000000000001'],
  ])('marks Grupos as the current page on %s', (_name, path) => {
    setPathname(path);
    render(<CareerTabs />);

    expect(screen.getByRole('link', { name: 'Grupos' })).toHaveAttribute('aria-current', 'page');
    expect(screen.getByRole('link', { name: 'HQ' })).not.toHaveAttribute('aria-current');
  });

  it('does not mark Grupos on another screen', () => {
    setPathname(gamePaths.market);
    render(<CareerTabs />);

    expect(screen.getByRole('link', { name: 'Grupos' })).not.toHaveAttribute('aria-current');
  });

  it('hides Job, Market, Renewals and Draft in a league and keeps the rest', () => {
    setPathname(gamePaths.dashboard);
    render(<CareerTabs showDraft showRenewals league />);

    expect(screen.getAllByRole('link').map((link) => link.textContent)).toEqual([
      'HQ',
      'Roster',
      'Schedule',
      'Standings',
      'News',
      'Grupos',
    ]);
  });

  it('shows Job and Market outside a league', () => {
    setPathname(gamePaths.dashboard);
    render(<CareerTabs showDraft showRenewals />);

    expect(screen.getAllByRole('link').map((link) => link.textContent)).toEqual([
      'HQ',
      'Roster',
      'Schedule',
      'Standings',
      'News',
      'Job',
      'Market',
      'Renewals',
      'Draft',
      'Grupos',
    ]);
  });
});
