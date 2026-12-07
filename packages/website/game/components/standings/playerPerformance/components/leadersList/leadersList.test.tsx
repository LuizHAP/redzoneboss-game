import { act, render, screen, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { LeadersList } from './leadersList';
import { STAT_CATEGORIES } from '../../statCategories';

import {
  installFakeIntersectionObserver,
  type FakeIntersectionObserver,
} from '@game/__tests__/fakeIntersectionObserver';
import type { LeaderEntry, StatLeadersRead } from '@game/server/data/stats/types';

vi.mock('next-themes', () => ({ useTheme: () => ({ resolvedTheme: 'light' }) }));

const category = STAT_CATEGORIES[0]!;
const team = {
  city: 'Green Bay',
  name: 'Packers',
  abbreviation: 'GB',
  primaryColor: '#203731',
  secondaryColor: '#FFB612',
  logoUrl: null,
};

const entry = (index: number, overrides: Partial<LeaderEntry> = {}): LeaderEntry => ({
  playerId: `p${index}`,
  firstName: 'Player',
  lastName: `Number${index}`,
  position: 'QB',
  teamId: 'gb',
  photoUrl: null,
  gamesPlayed: 4,
  value: 1000 - index,
  rank: index,
  ...overrides,
});

const rows = Array.from({ length: 30 }, (_, index) =>
  index === 20 ? entry(21, { firstName: 'Jordan', lastName: 'Love' }) : entry(index + 1)
);

const leaders = (overrides: Partial<StatLeadersRead> = {}): StatLeadersRead => ({
  category: 'passingYards',
  rows,
  teams: { gb: team },
  ownPlayerId: 'p21',
  ...overrides,
});

let fake: FakeIntersectionObserver;

beforeEach(() => {
  fake = installFakeIntersectionObserver();
});

afterEach(() => {
  fake.restore();
});

const ownRowElement = () => screen.getByText('Jordan Love').closest('li')!;
const rowObservers = () => fake.observers.filter((observer) => observer.element?.tagName === 'LI');

describe('LeadersList', () => {
  it('renders every player, more than ten', () => {
    render(<LeadersList leaders={leaders()} category={category} />);

    expect(screen.getAllByRole('listitem')).toHaveLength(30);
  });

  it('labels a focusable scrolling region', () => {
    render(<LeadersList leaders={leaders()} category={category} />);

    const region = screen.getByRole('region', { name: 'Passing Yards leaders, all players' });
    expect(region).toHaveAttribute('tabindex', '0');
    expect(region.className).toContain('overflow-y-auto');
  });

  it("pins the coach's row with his rank, value and per game while its place is out of view", () => {
    render(<LeadersList leaders={leaders()} category={category} />);
    expect(screen.getAllByText('Your player')).toHaveLength(1);

    act(() => fake.report(ownRowElement(), false));

    const bar = document.querySelector('[aria-hidden="true"].absolute')!;
    expect(bar).toHaveTextContent('Jordan Love');
    expect(bar).toHaveTextContent('21');
    expect(bar).toHaveTextContent('979');
    expect(bar).toHaveTextContent('244.8/game');
  });

  it('removes the bar when the row scrolls into view', () => {
    render(<LeadersList leaders={leaders()} category={category} />);
    const row = ownRowElement();
    act(() => fake.report(row, false));
    expect(document.querySelector('[aria-hidden="true"].absolute')).not.toBeNull();

    act(() => fake.report(row, true));

    expect(document.querySelector('[aria-hidden="true"].absolute')).toBeNull();
  });

  it('shows no bar before the observer reports, or when the coach is among the first rows', () => {
    render(<LeadersList leaders={leaders({ ownPlayerId: 'p2' })} category={category} />);
    expect(document.querySelector('[aria-hidden="true"].absolute')).toBeNull();

    act(() => fake.report(screen.getByText('Player Number2').closest('li')!, true));

    expect(document.querySelector('[aria-hidden="true"].absolute')).toBeNull();
  });

  it('shows no bar and no chip when the coach has no player', () => {
    render(<LeadersList leaders={leaders({ ownPlayerId: null })} category={category} />);

    expect(rowObservers()).toHaveLength(0);
    expect(screen.queryByText('Your player')).not.toBeInTheDocument();
    expect(document.querySelector('[aria-hidden="true"].absolute')).toBeNull();
  });

  it('leaves one real link for the coach for a screen reader, with the bar out of the tab order', () => {
    render(<LeadersList leaders={leaders()} category={category} />);
    act(() => fake.report(ownRowElement(), false));

    expect(screen.getAllByRole('link', { name: /Jordan Love/ })).toHaveLength(1);
    const barLink = document.querySelector('[aria-hidden="true"].absolute a')!;
    expect(barLink).toHaveAttribute('tabindex', '-1');
    expect(barLink.getAttribute('href')).toBe(
      screen.getByRole('link', { name: /Jordan Love/ }).getAttribute('href')
    );
  });

  it('highlights the coach once in the list, the bar being the only other copy', () => {
    render(<LeadersList leaders={leaders()} category={category} />);
    act(() => fake.report(ownRowElement(), false));

    const region = screen.getByRole('region');
    expect(region.querySelectorAll('.bg-primary\\/10')).toHaveLength(1);
    expect(within(region).getAllByText('Your player')).toHaveLength(1);
    expect(document.querySelectorAll('[aria-hidden="true"].absolute')).toHaveLength(1);
  });

  it('remounts the scrolling region when the category changes, so the scroll starts at the top', () => {
    const { rerender } = render(<LeadersList leaders={leaders()} category={category} />);
    const first = screen.getByRole('region');
    first.scrollTop = 300;

    rerender(
      <LeadersList
        leaders={leaders({ category: 'passingTouchdowns' })}
        category={STAT_CATEGORIES[1]!}
      />
    );

    const second = screen.getByRole('region');
    expect(second).not.toBe(first);
    expect(second.scrollTop).toBe(0);
  });

  it.each([
    [false, '0px 0px -62px 0px'],
    [true, '0px 0px -58px 0px'],
  ])('cuts the bar height off the observed box (wide screen: %s)', (wide, margin) => {
    const original = window.matchMedia;
    window.matchMedia = vi.fn().mockImplementation((query: string) => ({
      matches: wide,
      media: query,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
    })) as unknown as typeof window.matchMedia;

    render(<LeadersList leaders={leaders()} category={category} />);
    window.matchMedia = original;

    expect(rowObservers().map((observer) => observer.rootMargin)).toEqual([margin]);
  });
});
