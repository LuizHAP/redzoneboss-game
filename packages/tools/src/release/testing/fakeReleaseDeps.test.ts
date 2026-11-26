import { describe, expect, it } from 'vitest';

import { createFakeReleaseDeps } from './fakeReleaseDeps';

const history = [
  {
    sha: 'a'.repeat(40),
    subject: 'one (#1)',
    adds: { 'specs/001-x/spec.md': '# Feature Specification: X\n' },
  },
  { sha: 'b'.repeat(40), subject: 'side', firstParent: false },
  { sha: 'c'.repeat(40), subject: 'two (#2)' },
  { sha: 'd'.repeat(40), subject: 'three (#3)' },
];

describe('createFakeReleaseDeps', () => {
  it('lists first-parent commits after the tag up to the target, oldest first', async () => {
    const { deps } = createFakeReleaseDeps({ history });

    const range = await deps.git.firstParentChanges('a'.repeat(40), 'd'.repeat(40));

    expect(range.map((commit) => commit.subject)).toEqual(['two (#2)', 'three (#3)']);
    expect(await deps.git.firstParentChanges(undefined, 'd'.repeat(40))).toHaveLength(1);
  });

  it('tags, pushes and creates a release only after the tag is on the remote, and logs in order', async () => {
    const { deps, calls } = createFakeReleaseDeps({ history });

    await expect(deps.github.createRelease('v1.0.1', 'body')).rejects.toThrow(/tag/);
    await deps.git.createTag('v1.0.1', 'd'.repeat(40), 'Release v1.0.1');
    await deps.git.pushTag('v1.0.1');
    const url = await deps.github.createRelease('v1.0.1', 'body');

    expect(url).toContain('v1.0.1');
    expect((await deps.github.readRelease('v1.0.1'))?.body).toBe('body');
    expect(calls().slice(-4, -1)).toEqual([
      'git.createTag v1.0.1',
      'git.pushTag v1.0.1',
      'github.createRelease v1.0.1',
    ]);
  });

  it('answers ancestry by position and reads files as of a commit', async () => {
    const { deps } = createFakeReleaseDeps({ history });

    expect(await deps.git.isAncestor('a'.repeat(40), 'd'.repeat(40))).toBe(true);
    expect(await deps.git.isAncestor('d'.repeat(40), 'a'.repeat(40))).toBe(false);
    expect(await deps.git.addedFiles('a'.repeat(40))).toEqual(['specs/001-x/spec.md']);
    expect(await deps.git.readFileAt('a'.repeat(40), 'missing.md')).toBeUndefined();
  });

  it('fails a scripted method the given number of times, then works', async () => {
    const { deps, failNext } = createFakeReleaseDeps({ history });
    failNext('git.pushTag', 'network down');
    await deps.git.createTag('v1.0.1', 'd'.repeat(40), 'm');

    await expect(deps.git.pushTag('v1.0.1')).rejects.toThrow('network down');
    await expect(deps.git.pushTag('v1.0.1')).resolves.toBeUndefined();
  });

  it('throws for a method left unset and for a runaway call count', async () => {
    const { deps } = createFakeReleaseDeps({ history, unset: ['git.pushTag'] });

    await expect(deps.git.pushTag('v1.0.1')).rejects.toThrow('unexpected call: git.pushTag');
    await expect(async () => {
      for (let i = 0; i < 10_001; i += 1) await deps.git.fetchTags();
    }).rejects.toThrow(/10000/);
  });

  it('uses the fake clock', () => {
    const { deps } = createFakeReleaseDeps({ history, now: Date.parse('2026-11-25T14:03:00Z') });

    expect(deps.clock.now()).toBe(Date.parse('2026-11-25T14:03:00Z'));
  });

  it('keeps the lines passed to log, in order', () => {
    const { deps, lines } = createFakeReleaseDeps({ history });

    deps.log('first');
    deps.log('second');

    expect(lines()).toEqual(['first', 'second']);
  });
});
