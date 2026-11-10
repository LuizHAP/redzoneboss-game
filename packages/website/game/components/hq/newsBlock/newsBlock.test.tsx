import { fireEvent, render, screen, within } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { NewsBlock } from './newsBlock';

import { makeNewsItem } from '@game/__tests__/mocks/newsItems';
import { gamePaths } from '@game/navigation/gamePaths';

const trackEvent = vi.fn();
vi.mock('@/lib/analytics/trackEvent', () => ({
  trackEvent: (...args: unknown[]) => trackEvent(...args),
}));

beforeEach(() => {
  trackEvent.mockClear();
});

describe('the Central news block', () => {
  it('lists each news item with its type, title, body and week', () => {
    const items = [1, 2, 3, 4, 5].map((n) =>
      makeNewsItem({ id: `n${n}`, title: `Story ${n}`, body: `Body ${n}`, week: n })
    );

    render(<NewsBlock news={items} />);

    const rows = screen.getAllByRole('listitem');
    expect(rows).toHaveLength(5);
    expect(within(rows[2]!).getByText('Story 3')).toBeInTheDocument();
    expect(within(rows[2]!).getByText('Body 3')).toBeInTheDocument();
    expect(within(rows[2]!).getByText('Result')).toBeInTheDocument();
    expect(within(rows[2]!).getByText('Week 3')).toBeInTheDocument();
  });

  it('sets the title in the body font, as the rest of the Central does', () => {
    render(<NewsBlock news={[makeNewsItem({ id: 'a', title: 'Story A' })]} />);

    expect(screen.getByText('Story A').className).not.toContain('font-display');
  });

  it('marks only the importance 3 item as the top story', () => {
    render(
      <NewsBlock
        news={[makeNewsItem({ id: 'a', importance: 3 }), makeNewsItem({ id: 'b', importance: 2 })]}
      />
    );

    const [top, other] = screen.getAllByRole('listitem');
    expect(within(top!).getByText('Top story')).toBeInTheDocument();
    expect(within(other!).queryByText('Top story')).not.toBeInTheDocument();
  });

  it("marks only the items about the player's team", () => {
    render(
      <NewsBlock
        news={[makeNewsItem({ id: 'a', yours: true }), makeNewsItem({ id: 'b', yours: false })]}
      />
    );

    const [mine, other] = screen.getAllByRole('listitem');
    expect(within(mine!).getByText('Your team')).toBeInTheDocument();
    expect(within(other!).queryByText('Your team')).not.toBeInTheDocument();
  });

  it("draws the teams' logos", () => {
    render(<NewsBlock news={[makeNewsItem()]} />);

    const marks = within(screen.getByRole('listitem')).getAllByRole('img');
    expect(marks.map((mark) => mark.getAttribute('aria-label'))).toEqual([
      'Green Bay Packers',
      'Kansas City Chiefs',
    ]);
  });

  it('links the block and every item to the news page, noting they came from the Central', () => {
    render(<NewsBlock news={[makeNewsItem()]} />);

    const href = `${gamePaths.news}?from=central`;
    expect(screen.getByRole('link', { name: /All news/ })).toHaveAttribute('href', href);
    const item = within(screen.getByRole('listitem')).getByRole('link');
    expect(item).toHaveAttribute('href', href);
  });

  it('counts an item followed, with its type and importance', () => {
    render(<NewsBlock news={[makeNewsItem({ type: 'record', importance: 3 })]} />);

    fireEvent.click(within(screen.getByRole('listitem')).getByRole('link'));

    expect(trackEvent).toHaveBeenCalledWith('news_item_opened', {
      type: 'record',
      importance: 3,
    });
  });

  it('says news starts after the first week when there is none', () => {
    render(<NewsBlock news={[]} />);

    expect(
      screen.getByText('No news yet. It starts after the first week is played.')
    ).toBeInTheDocument();
    expect(screen.queryAllByRole('listitem')).toHaveLength(0);
  });
});
