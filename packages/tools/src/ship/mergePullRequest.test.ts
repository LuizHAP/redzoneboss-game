import { describe, expect, it } from 'vitest';

import { MERGE_COMMIT_READS } from './limits';
import { mergePullRequest } from './mergePullRequest';
import { createFakeShipDeps } from './testing/fakeShipDeps';
import { greenWorld, MERGE_SHA, openPullRequest } from './testing/greenWorld';

describe('mergePullRequest', () => {
  it('squash-merges with the head and returns the merge commit', async () => {
    const fake = createFakeShipDeps(greenWorld());
    const result = await mergePullRequest(openPullRequest(), fake.deps);
    expect(result).toEqual({ ok: true, value: { mergeCommitSha: MERGE_SHA, warnings: [] } });
    expect(fake.callsTo('github.mergeSquash')).toEqual([
      `github.mergeSquash(123,${openPullRequest().headSha})`,
    ]);
  });

  it('reads the merge commit until GitHub sets it', async () => {
    const world = greenWorld();
    world.mergeCommitHiddenReads = 3;
    const fake = createFakeShipDeps(world);
    const result = await mergePullRequest(openPullRequest(), fake.deps);
    expect(result.ok && result.value.mergeCommitSha).toBe(MERGE_SHA);
    expect(fake.callsTo('github.readPullRequest')).toHaveLength(4);
  });

  it('stops at merge when the merge commit never shows', async () => {
    const world = greenWorld();
    world.mergeCommitHiddenReads = 1000;
    const fake = createFakeShipDeps(world);
    const result = await mergePullRequest(openPullRequest(), fake.deps);
    expect(result.ok).toBe(false);
    expect(fake.callsTo('github.readPullRequest')).toHaveLength(MERGE_COMMIT_READS);
  });

  it('stops at merge with gh’s message and deletes nothing', async () => {
    const world = greenWorld();
    world.mergeResult = { error: 'Head branch was modified' };
    const fake = createFakeShipDeps(world);
    const result = await mergePullRequest(openPullRequest(), fake.deps);
    expect(result).toEqual({
      ok: false,
      stop: {
        step: 'merge',
        reason: 'gh could not merge pull request 123: Head branch was modified.',
        next: "The merge call failed. Run yarn ship 123 again: it checks the pull request's state and resumes or retries safely.",
      },
    });
    expect(fake.callsTo('github.deleteRemoteBranch')).toEqual([]);
  });

  it('warns and goes on when the branch deletion fails', async () => {
    const world = greenWorld();
    world.deleteBranchError = 'Reference does not exist';
    const fake = createFakeShipDeps(world);
    const result = await mergePullRequest(openPullRequest(), fake.deps);
    expect(result).toEqual({
      ok: true,
      value: {
        mergeCommitSha: MERGE_SHA,
        warnings: [
          'Warning: could not delete the remote branch lpansarini/red-1-thing: Reference does not exist.',
        ],
      },
    });
  });
});
