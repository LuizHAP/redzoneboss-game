import { describe, expect, it } from 'vitest';

import { recordRelease } from './recordRelease';
import { createFakeReleaseDeps } from './testing/fakeReleaseDeps';
import { mainHistory, sha } from './testing/sampleHistory';

const NOW = Date.parse('2026-11-25T14:03:00Z');
const ADDRESS = 'https://redzone-xxxx.vercel.app';

function world(subjects: string[], latest: { tag: string; at: number }) {
  return createFakeReleaseDeps({
    history: mainHistory(subjects),
    localTags: { [latest.tag]: { commit: sha(latest.at), time: NOW - 1000 } },
    remoteTags: { [latest.tag]: sha(latest.at) },
    now: NOW,
  });
}

describe('recordRelease, a new release', () => {
  it('tags the published commit, pushes, and creates one Release listing both changes', async () => {
    const { deps, writes, localTags, releases } = world(
      [
        'chore: old (#1)',
        'feat(field): First (#2)',
        'fix(league): Second (#3)',
        'docs: moved on (#4)',
      ],
      { tag: 'v1.4.0', at: 1 }
    );

    const outcome = await recordRelease(deps, { commit: sha(3), address: ADDRESS });

    expect(outcome).toEqual({
      kind: 'recorded',
      version: 'v1.5.0',
      releaseUrl: 'https://github.com/endzone-manager/endzone-simulator/releases/tag/v1.5.0',
      completed: false,
    });
    expect(writes()).toEqual([
      'git.createTag v1.5.0',
      'git.pushTag v1.5.0',
      'github.createRelease v1.5.0',
    ]);
    expect(localTags().get('v1.5.0')).toBe(sha(3));
    const body = releases().get('v1.5.0')!.body;
    expect(body).toContain('- Deployed: 2026-11-25T14:03:00Z');
    expect(body).toContain(`- Commit: [${sha(3)}]`);
    expect(body).toContain(`- Address: ${ADDRESS}`);
    expect(body).toContain('- Compare: [v1.4.0...v1.5.0]');
    expect(body).toContain('- #2 feat(field): First\n- #3 fix(league): Second\n');
    expect(body).not.toContain('moved on');
    expect(body).toContain('## For players\n\n- Fixes and improvements');
  });

  it.each([
    [['chore: a (#1)', 'fix: b (#2)'], 'v1.4.0', 'v1.4.1'],
    [['chore: a (#1)', 'fix: b (#2)', 'feat: c (#3)'], 'v1.4.2', 'v1.5.0'],
    [['chore: a (#1)', 'feat: b (#2)', 'feat!: c (#3)'], 'v1.4.2', 'v2.0.0'],
  ])('bumps by the largest change: %j after %s gives %s', async (subjects, latest, expected) => {
    const { deps } = world(subjects, { tag: latest, at: 1 });

    const outcome = await recordRelease(deps, { commit: sha(subjects.length), address: ADDRESS });

    expect(outcome).toMatchObject({ kind: 'recorded', version: expected });
  });

  it('still tags with no address and the Release says not available', async () => {
    const { deps, releases } = world(['chore: a (#1)', 'fix: b (#2)'], { tag: 'v1.4.0', at: 1 });

    await recordRelease(deps, { commit: sha(2), address: undefined });

    expect(releases().get('v1.4.1')!.body).toContain('- Address: not available');
  });
});
