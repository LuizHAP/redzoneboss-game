import type { NewsPage } from '@endzone/shared/types/news';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { getNewsPage } from './getNewsPage';

import { makeNewsItem } from '@game/__tests__/mocks/newsItems';
import type { TeamPlayer } from '@game/server/session/types';

const loadNewsPage = vi.fn();
vi.mock('@endzone/league/services/news/loadNewsPage', () => ({
  loadNewsPage: (...args: unknown[]) => loadNewsPage(...args),
}));
vi.mock('@game/server/db/database', () => ({ getDatabase: () => 'db' }));

const player = { teamId: 'team-gb', career: { seasonId: 'season-9' } } as TeamPlayer;

function pageOf(page: number, hasMore: boolean): NewsPage {
  return { items: [makeNewsItem({ id: `p${page}` })], page, hasMore, type: 'result' };
}

beforeEach(() => {
  loadNewsPage.mockReset();
});

function answerPages(lastPage: number, hasMoreOnLast: boolean) {
  loadNewsPage.mockImplementation(async (...args: unknown[]) => {
    const { page } = args[2] as { page: number };
    const answered = Math.min(page, lastPage);
    return pageOf(answered, answered < lastPage || hasMoreOnLast);
  });
}

describe('the news of the player team', () => {
  it('asks the league for the team, the type and the page', async () => {
    loadNewsPage.mockResolvedValue(pageOf(1, false));

    await getNewsPage(player, { type: 'result', page: 1 });

    expect(loadNewsPage).toHaveBeenCalledWith(
      'db',
      'team-gb',
      { type: 'result', page: 1 },
      'season-9'
    );
  });

  it('puts every page up to the asked one in a row, so Show more appends', async () => {
    answerPages(3, true);

    const news = await getNewsPage(player, { type: 'result', page: 3 });

    expect(news?.items.map((item) => item.id)).toEqual(['p1', 'p2', 'p3']);
    expect(news).toMatchObject({ page: 3, hasMore: true });
  });

  it('stops at the last page when the asked one is past the end', async () => {
    answerPages(2, false);

    const news = await getNewsPage(player, { type: 'result', page: 9 });

    expect(news?.items.map((item) => item.id)).toEqual(['p1', 'p2']);
    expect(loadNewsPage).toHaveBeenCalledTimes(2);
  });

  it('is empty for a team without a season', async () => {
    loadNewsPage.mockResolvedValue(null);

    expect(await getNewsPage(player, { type: null, page: 1 })).toBeNull();
  });
});
