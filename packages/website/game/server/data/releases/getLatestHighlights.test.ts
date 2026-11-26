import { beforeEach, describe, expect, it, vi } from 'vitest';

import { fetchGithubReleases } from './fetchGithubReleases';
import { forgetLatestReleases, getLatestHighlights, getLatestReleases } from './getLatestReleases';

vi.mock('./fetchGithubReleases', () => ({ fetchGithubReleases: vi.fn() }));

const entry = (version: string, headline = 'Um') => ({
  version,
  deployedAt: '2026-11-25T14:03:00Z',
  highlights: [{ headline, sentence: 'Frase.' }],
});
const read = vi.mocked(fetchGithubReleases);

beforeEach(() => {
  forgetLatestReleases();
  read.mockReset();
});

describe('getLatestHighlights', () => {
  it('shares one fetch with getLatestReleases, whichever is called first', async () => {
    read.mockResolvedValue({ releases: [], highlights: [entry('1.0.1')], failed: false });

    await getLatestReleases(0);
    const highlights = await getLatestHighlights(1_000);

    expect(read).toHaveBeenCalledTimes(1);
    expect(highlights).toEqual([entry('1.0.1')]);

    forgetLatestReleases();
    await getLatestHighlights(0);
    await getLatestReleases(1_000);
    expect(read).toHaveBeenCalledTimes(2);
  });

  it('gives the newest version first', async () => {
    read.mockResolvedValue({
      releases: [],
      highlights: [entry('1.9.0'), entry('1.10.0'), entry('1.2.3')],
      failed: false,
    });

    const highlights = await getLatestHighlights(0);

    expect(highlights.map(({ version }) => version)).toEqual(['1.10.0', '1.9.0', '1.2.3']);
  });

  it('gives none for a failed read and does not read again for 60 seconds', async () => {
    read.mockResolvedValue({ releases: [], highlights: [], failed: true });

    expect(await getLatestHighlights(0)).toEqual([]);
    await getLatestHighlights(59_999);
    expect(read).toHaveBeenCalledTimes(1);
    await getLatestHighlights(60_000);
    expect(read).toHaveBeenCalledTimes(2);
  });

  it('keeps a good answer for five minutes', async () => {
    read.mockResolvedValue({ releases: [], highlights: [entry('1.0.1')], failed: false });

    await getLatestHighlights(0);
    await getLatestHighlights(299_999);
    expect(read).toHaveBeenCalledTimes(1);
    await getLatestHighlights(300_000);

    expect(read).toHaveBeenCalledTimes(2);
  });
});
