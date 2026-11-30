import type { NewsPage } from '@endzone/shared/types/news';
import { fireEvent, render, screen, within } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { NewsScreen } from './newsScreen';

import { makeNewsItem } from '@game/__tests__/mocks/newsItems';
import { gamePaths } from '@game/navigation/gamePaths';

const trackEvent = vi.fn();
vi.mock('@/lib/analytics/trackEvent', () => ({
  trackEvent: (...args: unknown[]) => trackEvent(...args),
}));

function page(overrides: Partial<NewsPage> = {}): NewsPage {
  return {
    items: [
      makeNewsItem({ id: 'a', week: 8, title: 'Eight A', importance: 3, yours: true }),
      makeNewsItem({ id: 'b', week: 8, title: 'Eight B', importance: 1 }),
      makeNewsItem({ id: 'c', week: 7, title: 'Seven C', importance: 2, type: 'record' }),
    ],
    page: 1,
    hasMore: false,
    type: null,
    ...overrides,
  };
}

beforeEach(() => {
  trackEvent.mockClear();
});

describe('the league news page', () => {
  it('groups the items under their week, newest first', () => {
    render(<NewsScreen news={page()} source="menu" />);

    const eight = screen.getByRole('region', { name: 'Week 8' });
    const seven = screen.getByRole('region', { name: 'Week 7' });
    expect(within(eight).getAllByRole('listitem')).toHaveLength(2);
    expect(within(seven).getByText('Seven C')).toBeInTheDocument();
    expect(screen.getByText('3 stories · newest first')).toBeInTheDocument();
  });

  it('sets each title in the body font, as the rest of the game does', () => {
    render(<NewsScreen news={page()} source="menu" />);

    expect(screen.getByText('Eight A').className).not.toContain('font-display');
  });

  it('shows the type, the chip of the own team and the importance of each card', () => {
    render(<NewsScreen news={page()} source="menu" />);

    const [first] = screen.getAllByRole('listitem');
    expect(within(first!).getByText('Your team')).toBeInTheDocument();
    expect(within(first!).getByRole('img', { name: 'Importance 3 of 3' })).toBeInTheDocument();
    expect(screen.getByRole('img', { name: 'Importance 1 of 3' })).toBeInTheDocument();
    expect(screen.getByText('Record')).toBeInTheDocument();
  });

  it('links back to the HQ', () => {
    render(<NewsScreen news={page()} source="menu" />);

    expect(screen.getByRole('link', { name: '← HQ' })).toHaveAttribute('href', gamePaths.dashboard);
  });

  it('offers a link to each type and marks the one on', () => {
    render(<NewsScreen news={page({ type: 'record' })} source="menu" />);

    const filters = within(screen.getByRole('navigation', { name: 'News type' }));
    expect(filters.getByRole('link', { name: 'All' })).toHaveAttribute('href', gamePaths.news);
    expect(filters.getByRole('link', { name: 'Results' })).toHaveAttribute(
      'href',
      `${gamePaths.news}?type=result`
    );
    expect(filters.getByRole('link', { name: 'Records' })).toHaveAttribute('aria-current', 'page');
    expect(filters.getByRole('link', { name: 'All' })).not.toHaveAttribute('aria-current');
    expect(filters.getAllByRole('link').map((link) => link.textContent)).toEqual([
      'All',
      'Results',
      'Performances',
      'Records',
      'Playoffs',
      'Market',
      'Coaching',
      'Injuries',
    ]);
    expect(filters.getByRole('link', { name: 'Market' })).toHaveAttribute(
      'href',
      `${gamePaths.news}?type=market`
    );
  });

  it('ends the filters with Injuries and shows an injury item with its label', () => {
    const item = makeNewsItem({
      id: 'inj',
      week: 8,
      title: 'Pat Passer out 5 weeks with a knee injury',
      type: 'injury',
      importance: 1,
    });
    render(<NewsScreen news={page({ items: [item], type: 'injury' })} source="menu" />);

    const filters = within(screen.getByRole('navigation', { name: 'News type' }));
    expect(filters.getByRole('link', { name: 'Injuries' })).toHaveAttribute(
      'href',
      `${gamePaths.news}?type=injury`
    );
    expect(filters.getByRole('link', { name: 'Injuries' })).toHaveAttribute('aria-current', 'page');
    expect(screen.getByText('Injury')).toBeInTheDocument();
    expect(screen.getByText('Pat Passer out 5 weeks with a knee injury')).toBeInTheDocument();
  });

  it('counts a chosen type, or all', () => {
    render(<NewsScreen news={page()} source="menu" />);

    fireEvent.click(screen.getByRole('link', { name: 'Playoffs' }));
    fireEvent.click(screen.getByRole('link', { name: 'All' }));

    expect(trackEvent).toHaveBeenCalledWith('news_filtered', { type: 'playoffs' });
    expect(trackEvent).toHaveBeenCalledWith('news_filtered', { type: 'all' });
  });

  it('has a Coaching chip before Injuries, links it, marks it when current and counts the click', () => {
    render(<NewsScreen news={page({ type: 'coaching' })} source="menu" />);

    const chips = within(screen.getByRole('navigation', { name: 'News type' })).getAllByRole(
      'link'
    );
    const coaching = chips.at(-2)!;
    expect(coaching).toHaveTextContent('Coaching');
    expect(coaching).toHaveAttribute('href', `${gamePaths.news}?type=coaching`);
    expect(coaching).toHaveAttribute('aria-current', 'page');

    fireEvent.click(coaching);

    expect(trackEvent).toHaveBeenCalledWith('news_filtered', { type: 'coaching' });
  });

  it('labels a coaching item Coaching', () => {
    render(
      <NewsScreen
        news={page({
          items: [
            makeNewsItem({ id: 'fire', type: 'coaching', title: 'Panthers fire their head coach' }),
          ],
        })}
        source="menu"
      />
    );

    expect(screen.getByText('Coaching', { selector: 'span, p, div' })).toBeInTheDocument();
  });

  it('links Show more to the next page of the same type, only when there is more', () => {
    const { rerender } = render(
      <NewsScreen news={page({ hasMore: true, page: 2, type: 'result' })} source="menu" />
    );

    expect(screen.getByRole('link', { name: 'Show more' })).toHaveAttribute(
      'href',
      `${gamePaths.news}?type=result&page=3`
    );

    rerender(<NewsScreen news={page({ hasMore: false })} source="menu" />);

    expect(screen.queryByRole('link', { name: 'Show more' })).not.toBeInTheDocument();
  });

  it.each([
    ['playoffs', 'No news of this type yet. Playoff news starts when the playoff picture is set.'],
    ['record', 'No news of this type yet.'],
    [null, 'No news yet. It starts after the first week is played.'],
  ] as const)('says so when a %s filter has no items', (type, text) => {
    render(<NewsScreen news={page({ items: [], type })} source="menu" />);

    expect(screen.getByText(text)).toBeInTheDocument();
  });

  it('shows the empty state when the team has no season', () => {
    render(<NewsScreen news={null} source="menu" />);

    expect(
      screen.getByText('No news yet. It starts after the first week is played.')
    ).toBeInTheDocument();
  });

  it('counts the visit once, with its source and the items shown', () => {
    const { rerender } = render(<NewsScreen news={page()} source="central" />);
    rerender(<NewsScreen news={page({ items: [] })} source="central" />);

    const views = trackEvent.mock.calls.filter(([name]) => name === 'news_viewed');
    expect(views).toEqual([['news_viewed', { source: 'central', count: 3 }]]);
    expect(trackEvent).toHaveBeenCalledWith('feature_used', { feature: 'news' });
  });
});

describe('a player named in a story', () => {
  const gibbs = { id: '00-0039139', name: 'Jahmyr Gibbs' };

  it("links only the player's name to his page", () => {
    render(
      <NewsScreen
        news={page({
          items: [
            makeNewsItem({
              id: 'perf',
              type: 'performance',
              title: 'Jahmyr Gibbs rushes for 182 yards',
              playerIds: [gibbs.id],
              players: [gibbs],
            }),
          ],
        })}
        source="menu"
      />
    );

    const link = screen.getByRole('link', { name: 'Jahmyr Gibbs' });
    expect(link).toHaveAttribute('href', gamePaths.player(gibbs.id, 'news'));
    expect(screen.getByRole('heading', { level: 3 })).toHaveTextContent(
      'Jahmyr Gibbs rushes for 182 yards'
    );
  });

  it('links the whole title when the name is no longer in it', () => {
    render(
      <NewsScreen
        news={page({
          items: [
            makeNewsItem({
              id: 'perf',
              type: 'performance',
              title: 'J. Gibbs rushes for 182 yards',
              players: [gibbs],
            }),
          ],
        })}
        source="menu"
      />
    );

    expect(screen.getByRole('link', { name: 'J. Gibbs rushes for 182 yards' })).toHaveAttribute(
      'href',
      gamePaths.player(gibbs.id, 'news')
    );
  });

  it('has no player link on a story that names no player', () => {
    render(<NewsScreen news={page()} source="menu" />);

    const titles = screen.getAllByRole('heading', { level: 3 });
    for (const title of titles) expect(within(title).queryByRole('link')).toBeNull();
  });
});

describe('market news', () => {
  const hill = { id: 'p-hill', name: 'Marcus Hill' };
  const lowe = { id: 'p-lowe', name: 'Dan Lowe' };
  const trade = makeNewsItem({
    id: 'trade',
    type: 'market',
    title: 'Chiefs get Marcus Hill, Packers get Dan Lowe in a trade',
    body: 'Kansas City Chiefs receive Marcus Hill (WR, 84).',
    yours: true,
    playerIds: [hill.id, lowe.id],
    players: [hill, lowe],
  });

  it('shows the label, the chip of the own team, both names as links and the body', () => {
    render(<NewsScreen news={page({ items: [trade], type: 'market' })} source="menu" />);

    const card = screen.getByRole('listitem');
    expect(within(card).getByText('Market')).toBeInTheDocument();
    expect(within(card).getByText('Your team')).toBeInTheDocument();
    expect(within(card).getByRole('link', { name: 'Marcus Hill' })).toHaveAttribute(
      'href',
      gamePaths.player(hill.id, 'news')
    );
    expect(within(card).getByRole('link', { name: 'Dan Lowe' })).toHaveAttribute(
      'href',
      gamePaths.player(lowe.id, 'news')
    );
    expect(
      within(card).getByText('Kansas City Chiefs receive Marcus Hill (WR, 84).')
    ).toBeVisible();
  });

  it('counts the Market filter, marks it and links Show more to its next page', () => {
    render(
      <NewsScreen news={page({ items: [trade], type: 'market', hasMore: true })} source="menu" />
    );

    fireEvent.click(screen.getByRole('link', { name: 'Market' }));

    expect(trackEvent).toHaveBeenCalledWith('news_filtered', { type: 'market' });
    expect(screen.getByRole('navigation', { name: 'News type' })).toBeInTheDocument();
    expect(
      within(screen.getByRole('navigation', { name: 'News type' })).getByRole('link', {
        name: 'Market',
      })
    ).toHaveAttribute('aria-current', 'page');
    expect(screen.getByRole('link', { name: 'Show more' })).toHaveAttribute(
      'href',
      `${gamePaths.news}?type=market&page=2`
    );
  });

  it('says so when there is no market news', () => {
    render(<NewsScreen news={page({ items: [], type: 'market' })} source="menu" />);

    expect(screen.getByText('No news of this type yet.')).toBeInTheDocument();
  });

  it('groups week 0 as Offseason after the weeks, never as Week 0', () => {
    render(
      <NewsScreen
        news={page({
          items: [
            makeNewsItem({ id: 'w1', week: 1, title: 'One' }),
            makeNewsItem({ id: 'w0', week: 0, type: 'market', title: 'Zero' }),
          ],
        })}
        source="menu"
      />
    );

    const offseason = screen.getByRole('region', { name: 'Offseason' });
    expect(within(offseason).getByRole('heading', { level: 2 })).toHaveTextContent('Offseason');
    expect(within(offseason).getByText('Zero')).toBeInTheDocument();
    expect(screen.queryByText('Week 0')).not.toBeInTheDocument();
    const regions = screen.getAllByRole('region').map((r) => r.getAttribute('aria-label'));
    expect(regions).toEqual(['Week 1', 'Offseason']);
    expect(within(offseason).getAllByText('Offseason')).toHaveLength(2);
  });

  it('renders a story of a type it does not know with an empty label', () => {
    render(
      <NewsScreen
        news={page({
          items: [makeNewsItem({ id: 'u', type: 'unknown' as never, title: 'Strange news' })],
        })}
        source="menu"
      />
    );

    expect(screen.getByText('Strange news')).toBeInTheDocument();
  });
});
