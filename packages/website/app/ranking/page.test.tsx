import { beforeEach, describe, expect, it, vi } from 'vitest';

import RankingPage, { metadata } from './page';

import { makeRankingPage } from '@game/__tests__/mocks/rankingPage';

const getRankingPage = vi.fn();
vi.mock('@game/server/data/ranking/getRankingPage', () => ({
  getRankingPage: () => getRankingPage(),
}));
vi.mock('@game/screens/rankingScreen/rankingScreen', () => ({ RankingScreen: () => null }));

describe('the public ranking page', () => {
  beforeEach(() => {
    getRankingPage.mockReset();
    getRankingPage.mockResolvedValue(makeRankingPage());
  });

  it('renders for a visitor without a session, with no redirect', async () => {
    const element = await RankingPage({ searchParams: Promise.resolve({}) });

    expect(element.props).toMatchObject({ board: 'week', page: makeRankingPage() });
  });

  it('opens the board named in the address', async () => {
    const element = await RankingPage({ searchParams: Promise.resolve({ board: 'career' }) });

    expect(element.props.board).toBe('career');
  });

  it('falls back to the week board for a board it does not know', async () => {
    const element = await RankingPage({ searchParams: Promise.resolve({ board: 'forever' }) });

    expect(element.props.board).toBe('week');
  });

  it('gives the screen the moment the page was read at', async () => {
    const element = await RankingPage({ searchParams: Promise.resolve({}) });

    expect(Number.isNaN(Date.parse(element.props.now))).toBe(false);
  });

  it('has a title and a description', () => {
    expect(metadata.title).toBe('Coach ranking · Redzone Boss');
    expect(metadata.description).toEqual(expect.stringContaining('coach ranking'));
  });
});
