import { describe, expect, it } from 'vitest';

import { publishRecord } from './publishRecord';
import { createFakeReleaseDeps } from './testing/fakeReleaseDeps';
import { mainHistory, sha } from './testing/sampleHistory';
import type { ReleaseRecord } from './types';

const NOW = Date.parse('2026-11-25T14:03:00Z');
const record: ReleaseRecord = {
  tag: 'v1.0.1',
  commit: sha(2),
  previous: undefined,
  changes: [{ sha: sha(2), number: 2, title: 'fix: b', level: 'patch', addedSpecs: [] }],
  deployedAt: undefined,
  tagExists: false,
};

describe('publishRecord', () => {
  it('makes an annotated tag on the given commit, pushes it, then creates the Release with the body', async () => {
    const { deps, writes, localTags, releases, remoteTags } = createFakeReleaseDeps({
      history: mainHistory(['a', 'b', 'c']),
      repository: 'owner/name',
      now: NOW,
    });

    const result = await publishRecord(
      deps,
      record,
      { titles: ['A feature'], fixes: true },
      'https://x.app'
    );

    expect(writes()).toEqual([
      'git.createTag v1.0.1',
      'git.pushTag v1.0.1',
      'github.createRelease v1.0.1',
    ]);
    expect(localTags().get('v1.0.1')).toBe(sha(2));
    expect(remoteTags().get('v1.0.1')).toBe(sha(2));
    expect(result).toMatchObject({ kind: 'recorded', completed: false });
    const body = releases().get('v1.0.1')!.body;
    expect(body).toContain('- Deployed: 2026-11-25T14:03:00Z');
    expect(body).toContain('https://github.com/owner/name/commit/');
    expect(body).toContain('- Address: https://x.app');
    expect(body).toContain('- A feature\n- Fixes and improvements');
  });
});
