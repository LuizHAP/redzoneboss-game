import { describe, expect, it } from 'vitest';

import { checkBeforeMerge } from './checkBeforeMerge';
import { createFakeShipDeps } from './testing/fakeShipDeps';
import { greenWorld, openPullRequest } from './testing/greenWorld';

describe('checkBeforeMerge', () => {
  it('returns an open, ready pull request', async () => {
    const fake = createFakeShipDeps(greenWorld());
    expect(await checkBeforeMerge(123, fake.deps)).toEqual({ ok: true, value: openPullRequest() });
  });

  it('checks sign-in, then the link, then the pull request, then the behind count', async () => {
    const fake = createFakeShipDeps(greenWorld());
    await checkBeforeMerge(123, fake.deps);
    expect(fake.calls).toEqual([
      'github.assertSignedIn()',
      'machine.vercelLinked()',
      'github.readPullRequest(123)',
      'github.commitsBehindBase(main,' + openPullRequest().headSha + ')',
    ]);
  });

  it('stops on sign-in before it looks at the link', async () => {
    const world = { signedIn: false };
    const fake = createFakeShipDeps(world);
    const result = await checkBeforeMerge(123, fake.deps);
    expect(result.ok).toBe(false);
    expect(fake.calls).toEqual(['github.assertSignedIn()']);
  });

  it('runs only sign-in and the link for a merged pull request', async () => {
    const world = greenWorld();
    world.pullRequest = openPullRequest({ state: 'MERGED', isDraft: true, isFork: true });
    delete world.behindBy;
    const fake = createFakeShipDeps(world);
    const result = await checkBeforeMerge(123, fake.deps);
    expect(result.ok).toBe(true);
    expect(fake.callsTo('github.commitsBehindBase')).toEqual([]);
  });
});
