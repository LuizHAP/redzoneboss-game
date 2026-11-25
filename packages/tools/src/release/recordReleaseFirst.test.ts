import { describe, expect, it } from 'vitest';

import { recordRelease } from './recordRelease';
import { createFakeReleaseDeps } from './testing/fakeReleaseDeps';
import { mainHistory, sha } from './testing/sampleHistory';

const NOW = Date.parse('2026-11-25T14:03:00Z');

function run(subjects: string[]) {
  const fake = createFakeReleaseDeps({ history: mainHistory(subjects), now: NOW });
  const lines: string[] = [];
  fake.deps.log = (line) => lines.push(line);
  return {
    ...fake,
    lines,
    record: () => recordRelease(fake.deps, { commit: sha(subjects.length), address: undefined }),
  };
}

describe('recordRelease, the first release', () => {
  it.each([
    ['feat(field): a (#600)', 'v1.1.0'],
    ['fix(league): a (#600)', 'v1.0.1'],
    ['RED-117: a (#600)', 'v1.1.0'],
  ])('starts from 1.0.0: %s gives %s', async (last, expected) => {
    const subjects = [...Array.from({ length: 5 }, (_, i) => `chore: old ${i} (#${i + 1})`), last];

    const { record } = run(subjects);

    expect(await record()).toMatchObject({ kind: 'recorded', version: expected });
  });

  it('lists the published commit only, notes the earlier history and has no Compare', async () => {
    const { record, releases, lines } = run([
      'chore: old (#1)',
      'chore: older (#2)',
      'feat: new (#3)',
    ]);

    await record();

    const body = releases().get('v1.1.0')!.body;
    expect(body).toContain(
      '## Changes\n\n- #3 feat: new\n\nEarlier history is not covered by this release.'
    );
    expect(body).not.toContain('old');
    expect(body).not.toContain('Compare');
    expect(lines).toContain('Release: no tag yet, starting from 1.0.0 (minor, 1 change)');
  });
});
