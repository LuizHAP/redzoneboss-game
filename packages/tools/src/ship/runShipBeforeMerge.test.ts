import { describe, expect, it } from 'vitest';

import { MERGEABLE_READS } from './limits';
import { runShip } from './runShip';
import { createFakeShipDeps, type FakeWorld } from './testing/fakeShipDeps';
import { greenWorld, openPullRequest, PULL_REQUEST_NUMBER } from './testing/greenWorld';

async function shipWith(change: (world: FakeWorld) => void) {
  const world = greenWorld();
  change(world);
  const fake = createFakeShipDeps(world);
  const report = await runShip(PULL_REQUEST_NUMBER, fake.deps);
  return { fake, report };
}

function expectStopBeforeMerge(
  { fake, report }: Awaited<ReturnType<typeof shipWith>>,
  reason: string,
  next: string
) {
  expect(report.outcome).toEqual({
    kind: 'stopped',
    stop: { step: 'checks before the merge', reason, next },
  });
  expect(report.mergeCommit).toBe('not merged');
  expect(fake.callsTo('github.mergeSquash')).toEqual([]);
  expect(fake.callsTo('machine.runCiLocal')).toEqual([]);
  expect(fake.callsTo('machine.runDeploy')).toEqual([]);
}

describe('runShip stops before the merge', () => {
  it('when the Vercel project is not linked', async () => {
    const result = await shipWith((world) => {
      world.vercelLinked = false;
    });
    expectStopBeforeMerge(
      result,
      "The site's Vercel project is not linked on this machine.",
      'cd packages/website && yarn dlx vercel@60.1.3 login && yarn dlx vercel@60.1.3 link'
    );
  });

  it('when gh is not signed in', async () => {
    const result = await shipWith((world) => {
      world.signedIn = false;
    });
    expectStopBeforeMerge(
      result,
      'gh is not signed in.',
      'Run "gh auth login", then yarn ship 123 again.'
    );
  });

  it('when the pull request does not exist', async () => {
    const result = await shipWith((world) => {
      world.pullRequest = null;
    });
    expectStopBeforeMerge(
      result,
      'Pull request 123 was not found in this repository.',
      'Check the number.'
    );
  });

  it('when the pull request is closed', async () => {
    const result = await shipWith((world) => {
      world.pullRequest = openPullRequest({ state: 'CLOSED' });
    });
    expectStopBeforeMerge(
      result,
      'Pull request 123 is closed and was not merged.',
      'Reopen it, or open a new one.'
    );
  });

  it('when it is a draft', async () => {
    const result = await shipWith((world) => {
      world.pullRequest = openPullRequest({ isDraft: true });
    });
    expectStopBeforeMerge(result, 'Pull request 123 is a draft.', 'Mark it ready for review.');
  });

  it('when the base is not main', async () => {
    const result = await shipWith((world) => {
      world.pullRequest = openPullRequest({ baseBranch: 'develop' });
    });
    expectStopBeforeMerge(
      result,
      'Pull request 123 targets develop, not main.',
      'yarn ship publishes main; retarget the pull request.'
    );
  });

  it('when it comes from a fork', async () => {
    const result = await shipWith((world) => {
      world.pullRequest = openPullRequest({ isFork: true });
    });
    expectStopBeforeMerge(
      result,
      'Pull request 123 comes from a fork.',
      'yarn ship merges branches of this repository only.'
    );
  });

  it('when it has conflicts', async () => {
    const result = await shipWith((world) => {
      world.pullRequest = openPullRequest({ mergeable: 'CONFLICTING' });
    });
    expectStopBeforeMerge(
      result,
      'Pull request 123 has conflicts with main.',
      'Update the branch, resolve them, and run yarn ci:local again.'
    );
  });

  it('when mergeability stays unknown on every read', async () => {
    const result = await shipWith((world) => {
      world.pullRequest = openPullRequest({ mergeable: 'UNKNOWN' });
    });
    expectStopBeforeMerge(
      result,
      'GitHub has not yet worked out whether 123 merges.',
      'Run yarn ship 123 again in a minute.'
    );
    expect(result.fake.callsTo('github.readPullRequest')).toHaveLength(MERGEABLE_READS);
  });

  it('goes on when mergeability is unknown and then known', async () => {
    const result = await shipWith((world) => {
      world.pullRequest = openPullRequest({ mergeable: 'UNKNOWN' });
      world.hooks = {
        'github.readPullRequest': (count, current) => {
          if (count === 3 && current.pullRequest) current.pullRequest.mergeable = 'MERGEABLE';
        },
      };
    });
    expect(result.report.outcome.kind).toBe('published');
  });

  it('when the head is behind main, before any ci:local', async () => {
    const result = await shipWith((world) => {
      world.behindBy = 2;
      world.localCi = {};
      world.runningCiLocal = null;
    });
    expectStopBeforeMerge(
      result,
      "The head abc1234 is 2 commits behind main. A squash would give main files that differ from the head's, so yarn deploy:website would not accept its local-ci.",
      'Update the branch and run yarn ci:local again.'
    );
  });
});
