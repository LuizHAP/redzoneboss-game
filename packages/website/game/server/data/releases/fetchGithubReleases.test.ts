import { formatReleaseBody } from '@endzone/shared/utils/formatReleaseBody';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { fetchGithubReleases } from './fetchGithubReleases';

const body = (items: string[], deployedAt = '2026-11-25T14:03:00Z') =>
  formatReleaseBody({
    version: '1.5.0',
    tag: 'v1.5.0',
    previousTag: undefined,
    deployedAt,
    commit: 'a'.repeat(40),
    repository: 'o/r',
    address: undefined,
    changes: [],
    earlierHistoryNotCovered: false,
    playerItems: items,
  });

const release = (tag: string, overrides: Record<string, unknown> = {}) => ({
  tag_name: tag,
  draft: false,
  body: body(['A feature']),
  ...overrides,
});

const answer = (payload: unknown, status = 200) =>
  vi.fn().mockResolvedValue(new Response(JSON.stringify(payload), { status }));

beforeEach(() => {
  vi.stubEnv('GITHUB_RELEASES_TOKEN', 'secret-token');
  vi.stubEnv('GITHUB_RELEASES_REPO', '');
  vi.spyOn(console, 'warn').mockImplementation(() => undefined);
});
afterEach(() => vi.unstubAllEnvs());

describe('fetchGithubReleases', () => {
  it('asks the REST API for 30 releases with the token, uncached, with a 3 second limit', async () => {
    const fetchImpl = answer([]);

    await fetchGithubReleases(fetchImpl);

    const [url, init] = fetchImpl.mock.calls[0]!;
    expect(url).toBe(
      'https://api.github.com/repos/endzone-manager/endzone-simulator/releases?per_page=30'
    );
    expect(init.headers).toEqual({
      Authorization: 'Bearer secret-token',
      Accept: 'application/vnd.github+json',
      'X-GitHub-Api-Version': '2022-11-28',
      'User-Agent': 'redzone-boss-site',
    });
    expect(init.cache).toBe('no-store');
    expect(init.signal).toBeInstanceOf(AbortSignal);
  });

  it('uses the repository variable when it is set', async () => {
    vi.stubEnv('GITHUB_RELEASES_REPO', 'me/scratch');
    const fetchImpl = answer([]);

    await fetchGithubReleases(fetchImpl);

    expect(fetchImpl.mock.calls[0]![0]).toBe(
      'https://api.github.com/repos/me/scratch/releases?per_page=30'
    );
  });

  it('maps usable releases and drops drafts, other tags and unreadable bodies', async () => {
    const fetchImpl = answer([
      release('v1.5.0'),
      release('v1.4.0', { draft: true }),
      release('nightly'),
      release('v1.3', {}),
      release('v1.2.0', { body: 'hand written, no sections' }),
      release('v1.1.0', { body: null }),
    ]);

    const read = await fetchGithubReleases(fetchImpl);

    expect(read).toEqual({
      releases: [{ version: '1.5.0', deployedAt: '2026-11-25T14:03:00Z', items: ['A feature'] }],
      failed: false,
    });
  });

  it('keeps a script title as text', async () => {
    const fetchImpl = answer([release('v1.5.0', { body: body(['<script>x</script>']) })]);

    const { releases } = await fetchGithubReleases(fetchImpl);

    expect(releases[0]?.items).toEqual(['<script>x</script>']);
  });

  it('makes no request and no warning without a token', async () => {
    vi.stubEnv('GITHUB_RELEASES_TOKEN', '');
    const fetchImpl = answer([]);

    const read = await fetchGithubReleases(fetchImpl);

    expect(fetchImpl).not.toHaveBeenCalled();
    expect(console.warn).not.toHaveBeenCalled();
    expect(read).toEqual({ releases: [], failed: true });
  });

  it.each([
    ['a non-200 answer', () => answer({ message: 'Bad credentials' }, 401)],
    ['a timeout', () => vi.fn().mockRejectedValue(new DOMException('timed out', 'TimeoutError'))],
    ['bad JSON', () => vi.fn().mockResolvedValue(new Response('not json', { status: 200 }))],
    ['a body that is not a list', () => answer({ releases: [] })],
  ])('gives none and one warning for %s', async (_name, makeFetch) => {
    const read = await fetchGithubReleases(makeFetch());

    expect(read).toEqual({ releases: [], failed: true });
    expect(console.warn).toHaveBeenCalledTimes(1);
    expect(vi.mocked(console.warn).mock.calls[0]![0]).toMatch(/^\[releases\] /);
    expect(JSON.stringify(vi.mocked(console.warn).mock.calls)).not.toContain('secret-token');
  });
});
