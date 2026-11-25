import { isValidElement, type ReactElement } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import AboutPage from './page';

const order: string[] = [];
const getLatestReleases = vi.fn();
vi.mock('next/server', () => ({
  connection: () => {
    order.push('connection');
    return Promise.resolve();
  },
}));
vi.mock('@game/server/data/releases/getLatestReleases', () => ({
  getLatestReleases: () => {
    order.push('read');
    return getLatestReleases();
  },
}));
vi.mock('@game/screens/aboutScreen/aboutScreen', () => ({ AboutScreen: () => null }));

const releasesPassed = (page: ReactElement<{ children: ReactElement<{ releases: unknown }> }>) =>
  page.props.children.props.releases;

describe('the About page', () => {
  beforeEach(() => {
    order.length = 0;
    getLatestReleases.mockReset();
  });

  it('waits for the request, then passes the releases to the screen', async () => {
    const releases = [{ version: '1.5.0', deployedAt: '2026-11-25T14:03:00Z', items: ['x'] }];
    getLatestReleases.mockResolvedValue(releases);

    const page = await AboutPage();

    expect(order).toEqual(['connection', 'read']);
    expect(isValidElement(page)).toBe(true);
    expect(releasesPassed(page as never)).toBe(releases);
  });

  it('renders the screen with none when the read gives nothing', async () => {
    getLatestReleases.mockResolvedValue([]);

    const page = await AboutPage();

    expect(releasesPassed(page as never)).toEqual([]);
  });
});
