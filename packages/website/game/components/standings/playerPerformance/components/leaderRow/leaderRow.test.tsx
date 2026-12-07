import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import { LeaderRow } from './leaderRow';
import type { LeaderRowProps } from './types';
import { STAT_CATEGORIES } from '../../statCategories';

vi.mock('next-themes', () => ({ useTheme: () => ({ resolvedTheme: 'light' }) }));

const yards = STAT_CATEGORIES.find((option) => option.key === 'passingYards')!;
const touchdowns = STAT_CATEGORIES.find((option) => option.key === 'passingTouchdowns')!;

const team = {
  city: 'Green Bay',
  name: 'Packers',
  abbreviation: 'GB',
  primaryColor: '#203731',
  secondaryColor: '#FFB612',
  logoUrl: 'https://example.test/teamLogos/gb.png',
};

const props = (overrides: Partial<LeaderRowProps> = {}): LeaderRowProps => ({
  entry: {
    playerId: 'p1',
    firstName: 'Jordan',
    lastName: 'Love',
    position: 'QB',
    teamId: 'gb',
    photoUrl: 'https://static.www.nfl.com/image/upload/f_auto,q_auto/league/abc123',
    gamesPlayed: 4,
    value: 921,
    rank: 31,
  },
  team,
  category: yards,
  isOwn: false,
  href: '/play/players/p1?from=standings&category=passingYards',
  ...overrides,
});

const renderRow = (overrides: Partial<LeaderRowProps> = {}) =>
  render(
    <ol>
      <LeaderRow {...props(overrides)} />
    </ol>
  );

describe('LeaderRow', () => {
  it("shows the player's photo, the rank, the value and the per game value", () => {
    renderRow();

    expect(screen.getByRole('img', { name: 'Jordan Love' })).toHaveAttribute(
      'src',
      expect.stringContaining('c_thumb,g_face')
    );
    expect(screen.getByText('31')).toBeInTheDocument();
    expect(screen.getByText('921')).toBeInTheDocument();
    expect(screen.getByText('230.3/game')).toBeInTheDocument();
  });

  it.each([
    ['no photo', null],
    ['a broken photo', 'https://example.test/broken.png'],
  ])('shows the initials for %s', (_label, photoUrl) => {
    renderRow({ entry: { ...props().entry, photoUrl } });
    if (photoUrl !== null) fireEvent.error(screen.getByRole('img', { name: 'Jordan Love' }));

    expect(screen.queryByRole('img', { name: 'Jordan Love' })).not.toBeInTheDocument();
    expect(screen.getByText('JL')).toBeInTheDocument();
  });

  it("draws the team's logo and its abbreviation in the sub line", () => {
    renderRow();

    expect(screen.getByRole('img', { name: 'Green Bay Packers' })).toHaveAttribute(
      'src',
      expect.stringContaining('gb')
    );
    expect(screen.getByText('QB · GB · 4 games')).toBeInTheDocument();
  });

  it.each([
    ['has no logo', { ...team, logoUrl: null }],
    ['has a logo that breaks', team],
  ])('draws the colored badge when the team %s', (_label, markTeam) => {
    renderRow({ team: markTeam });
    const logo = screen.queryByRole('img', { name: 'Green Bay Packers' });
    if (logo !== null && logo.tagName === 'IMG') fireEvent.error(logo);

    const badge = screen.getByRole('img', { name: 'Green Bay Packers' });
    expect(badge.tagName).toBe('DIV');
    expect(screen.getByText('QB · GB · 4 games')).toBeInTheDocument();
  });

  it('shows a per game value with one decimal in a touchdown category too', () => {
    renderRow({ category: touchdowns, entry: { ...props().entry, value: 9, gamesPlayed: 4 } });

    expect(screen.getByText('2.3/game')).toBeInTheDocument();
  });

  it('shows 0.0 a game with no games', () => {
    renderRow({ entry: { ...props().entry, value: 0, gamesPlayed: 0 } });

    expect(screen.getByText('0.0/game')).toBeInTheDocument();
  });

  it('shows a dash for a null rank', () => {
    renderRow({ entry: { ...props().entry, rank: null } });

    expect(screen.getByText('–')).toBeInTheDocument();
  });

  it('shows the chip and the highlight only for the own player', () => {
    const { rerender } = renderRow();
    expect(screen.queryByText('Your player')).not.toBeInTheDocument();
    expect(screen.getByRole('link').className).not.toContain('bg-primary/10');

    rerender(
      <ol>
        <LeaderRow {...props({ isOwn: true })} />
      </ol>
    );
    expect(screen.getByText('Your player')).toBeInTheDocument();
    expect(screen.getByRole('link').className).toContain('bg-primary/10');
  });

  it('is one link to the player page, with a name that cannot push the value', () => {
    renderRow();

    expect(screen.getAllByRole('link')).toHaveLength(1);
    expect(screen.getByRole('link')).toHaveAttribute(
      'href',
      '/play/players/p1?from=standings&category=passingYards'
    );
    const name = screen.getByText('Jordan Love');
    expect(name.className).toContain('truncate');
    expect(name.parentElement?.className).toContain('min-w-0');
  });
});
