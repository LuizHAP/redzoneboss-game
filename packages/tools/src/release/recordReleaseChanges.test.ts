import { describe, expect, it } from 'vitest';

import { recordRelease } from './recordRelease';
import { createFakeReleaseDeps } from './testing/fakeReleaseDeps';
import { mainHistory, sha } from './testing/sampleHistory';

const NOW = Date.parse('2026-11-25T14:03:00Z');
const history = mainHistory([
  'chore: base (#1)',
  'fix: one (#2)',
  'fix: two (#3)',
  'Fix the thing nobody numbered',
  'fix: after - #106',
]);

function changesOf(body: string): string[] {
  return (body.split('## Changes\n\n')[1] ?? '').split('\n\n')[0]!.split('\n');
}

describe('recordRelease, what each Release lists', () => {
  it('lists only the commits after the previous tag, up to its own, oldest first', async () => {
    const { deps, releases } = createFakeReleaseDeps({
      history,
      localTags: { 'v1.4.0': { commit: sha(1) } },
      remoteTags: { 'v1.4.0': sha(1) },
      now: NOW,
    });

    await recordRelease(deps, { commit: sha(3), address: undefined });
    await recordRelease(deps, { commit: sha(5), address: undefined });

    const first = releases().get('v1.4.1')!.body;
    const second = releases().get('v1.4.2')!.body;
    expect(changesOf(first)).toEqual(['- #2 fix: one', '- #3 fix: two']);
    expect(first).toContain('- Compare: [v1.4.0...v1.4.1]');
    expect(changesOf(second)).toEqual([
      `- ${sha(4).slice(0, 7)} Fix the thing nobody numbered`,
      '- #106 fix: after',
    ]);
    expect(second).toContain('- Compare: [v1.4.1...v1.4.2]');
    expect(second).not.toContain('fix: one');
  });
});
