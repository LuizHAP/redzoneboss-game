import type { ReleaseSummary } from '@endzone/shared/types/releaseNotes';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { fetchGithubReleases } from './fetchGithubReleases';
import { forgetLatestReleases, getLatestReleases } from './getLatestReleases';

vi.mock('./fetchGithubReleases', () => ({ fetchGithubReleases: vi.fn() }));

const summary = (version: string): ReleaseSummary => ({
  version,
  deployedAt: '2026-11-25T14:03:00Z',
  items: ['x'],
});
const good = (...versions: string[]) => ({
  releases: versions.map(summary),
  highlights: [],
  failed: false,
});
const read = vi.mocked(fetchGithubReleases);

beforeEach(() => {
  forgetLatestReleases();
  read.mockReset();
});

describe('getLatestReleases', () => {
  it('sorts by version, newest first', async () => {
    read.mockResolvedValue(good('1.9.0', '1.10.0', '1.2.3'));

    const releases = await getLatestReleases(0);

    expect(releases.map(({ version }) => version)).toEqual(['1.10.0', '1.9.0', '1.2.3']);
  });

  it('reads once inside five minutes and again after', async () => {
    read.mockResolvedValue(good('1.0.1'));

    await getLatestReleases(0);
    await getLatestReleases(299_999);
    expect(read).toHaveBeenCalledTimes(1);
    await getLatestReleases(300_000);

    expect(read).toHaveBeenCalledTimes(2);
  });

  it('gives none for a failed read and does not retry for 60 seconds', async () => {
    read.mockResolvedValue({ releases: [], highlights: [], failed: true });

    expect(await getLatestReleases(0)).toEqual([]);
    await getLatestReleases(59_999);
    expect(read).toHaveBeenCalledTimes(1);
    read.mockResolvedValue(good('1.0.1'));
    expect((await getLatestReleases(60_000)).map(({ version }) => version)).toEqual(['1.0.1']);
    expect(read).toHaveBeenCalledTimes(2);
  });

  it('keeps a good answer with no usable release for five minutes', async () => {
    read.mockResolvedValue(good());

    await getLatestReleases(0);
    await getLatestReleases(120_000);

    expect(read).toHaveBeenCalledTimes(1);
  });

  it('forgets the answer on request', async () => {
    read.mockResolvedValue(good('1.0.1'));

    await getLatestReleases(0);
    forgetLatestReleases();
    await getLatestReleases(1);

    expect(read).toHaveBeenCalledTimes(2);
  });
});
