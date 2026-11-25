import { describe, expect, it } from 'vitest';

import { runShip } from './runShip';
import { createFakeShipDeps, type FakeWorld } from './testing/fakeShipDeps';
import { greenWorld, HEAD_SHA, openPullRequest, PULL_REQUEST_NUMBER } from './testing/greenWorld';
import type { PullRequest } from './types';

const green = { state: 'success', description: 'Passed' } as const;

async function shipWith(change: (world: FakeWorld) => void) {
  const world = greenWorld();
  change(world);
  const fake = createFakeShipDeps(world);
  const report = await runShip(PULL_REQUEST_NUMBER, fake.deps);
  return { fake, report };
}

function expectStopWithoutMerge(
  { fake, report }: Awaited<ReturnType<typeof shipWith>>,
  reason: string
) {
  expect(report.outcome).toMatchObject({
    kind: 'stopped',
    stop: { step: 'checks before the merge' },
  });
  expect(report.outcome.kind === 'stopped' && report.outcome.stop.reason).toContain(reason);
  expect(report.mergeCommit).toBe('not merged');
  expect(fake.callsTo('github.mergeSquash')).toEqual([]);
}

describe('runShip checks again right before the merge', () => {
  it('stops when main advanced during a pending local-ci wait', async () => {
    const result = await shipWith((world) => {
      world.localCi = { [HEAD_SHA]: { state: 'pending', description: '' } };
      world.hooks = {
        'github.readLocalCi': (count, current) => {
          if (count === 3) {
            current.localCi = { [HEAD_SHA]: green };
            current.behindBy = 2;
          }
        },
      };
    });
    expectStopWithoutMerge(result, 'is 2 commits behind main');
  });

  it('stops when main advanced during the ci:local run', async () => {
    const result = await shipWith((world) => {
      world.localCi = {};
      world.onRunCiLocal = (sha, current) => {
        current.localCi = { [sha]: green };
        current.behindBy = 1;
        return { exitCode: 0 };
      };
    });
    expectStopWithoutMerge(result, 'is 1 commit behind main');
    expect(result.fake.callsTo('machine.runCiLocal')).toHaveLength(1);
  });

  it.each<[string, Partial<PullRequest>, string]>([
    ['turned draft', { isDraft: true }, 'is a draft'],
    ['was closed', { state: 'CLOSED' }, 'is closed and was not merged'],
    ['was retargeted', { baseBranch: 'develop' }, 'targets develop, not main'],
    ['got conflicts', { mergeable: 'CONFLICTING' }, 'has conflicts with main'],
    ['was merged elsewhere', { state: 'MERGED' }, 'was merged while waiting'],
  ])('stops when the pull request %s during the wait', async (_name, change, reason) => {
    const result = await shipWith((world) => {
      world.localCi = { [HEAD_SHA]: { state: 'pending', description: '' } };
      world.hooks = {
        'github.readLocalCi': (count, current) => {
          if (count === 3) {
            current.localCi = { [HEAD_SHA]: green };
            current.pullRequest = openPullRequest(change);
          }
        },
      };
    });
    expectStopWithoutMerge(result, reason);
  });

  it('merges when nothing changed during the wait', async () => {
    const { fake, report } = await shipWith((world) => {
      world.localCi = { [HEAD_SHA]: { state: 'pending', description: '' } };
      world.hooks = {
        'github.readLocalCi': (count, current) => {
          if (count === 3) current.localCi = { [HEAD_SHA]: green };
        },
      };
    });
    expect(report.outcome.kind).toBe('published');
    expect(fake.callsTo('github.commitsBehindBase')).toHaveLength(2);
  });
});
