import { describe, expect, it } from 'vitest';

import { recordRelease } from './recordRelease';
import { createFakeReleaseDeps } from './testing/fakeReleaseDeps';
import { mainHistory, sha } from './testing/sampleHistory';

const NOW = Date.parse('2026-11-25T14:03:00Z');
const history = mainHistory(['chore: a (#1)', 'fix: b (#2)', 'feat: c (#3)']);

describe('recordRelease, the same commit again', () => {
  it('makes no write for a commit with its tag and Release', async () => {
    const { deps, writes } = createFakeReleaseDeps({
      history,
      localTags: { 'v1.4.1': { commit: sha(2), time: NOW } },
      remoteTags: { 'v1.4.1': sha(2) },
      releases: { 'v1.4.1': { url: 'https://example.test/r', body: 'x' } },
      now: NOW,
    });

    const outcome = await recordRelease(deps, { commit: sha(2), address: undefined });

    expect(outcome).toEqual({
      kind: 'alreadyReleased',
      version: 'v1.4.1',
      releaseUrl: 'https://example.test/r',
    });
    expect(writes()).toEqual([]);
  });

  it('gives one tag and one Release when run twice', async () => {
    const { deps, writes, localTags, releases } = createFakeReleaseDeps({
      history,
      localTags: { 'v1.4.0': { commit: sha(1) } },
      remoteTags: { 'v1.4.0': sha(1) },
      now: NOW,
    });

    await recordRelease(deps, { commit: sha(2), address: undefined });
    const second = await recordRelease(deps, { commit: sha(2), address: undefined });

    expect(second).toMatchObject({ kind: 'alreadyReleased', version: 'v1.4.1' });
    expect(writes()).toHaveLength(3);
    expect([...localTags().keys()]).toEqual(['v1.4.0', 'v1.4.1']);
    expect(releases().size).toBe(1);
  });

  it('writes nothing for a commit a later release already holds', async () => {
    const { deps, writes } = createFakeReleaseDeps({
      history,
      localTags: { 'v1.5.0': { commit: sha(3) } },
      remoteTags: { 'v1.5.0': sha(3) },
      now: NOW,
    });

    const outcome = await recordRelease(deps, { commit: sha(2), address: undefined });

    expect(outcome).toEqual({ kind: 'covered', version: 'v1.5.0', commit: sha(2) });
    expect(writes()).toEqual([]);
  });
});
