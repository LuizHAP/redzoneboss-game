import { describe, expect, it } from 'vitest';

import { exitCodeOf } from './formatShipReport';
import { runShip } from './runShip';
import { createFakeShipDeps } from './testing/fakeShipDeps';
import {
  BRANCH,
  greenWorld,
  MERGE_SHA,
  openPullRequest,
  PULL_REQUEST_NUMBER,
} from './testing/greenWorld';

describe('runShip and the remote branch', () => {
  it('deletes the remote branch after the merge and before the deploy', async () => {
    const fake = createFakeShipDeps(greenWorld());
    await runShip(PULL_REQUEST_NUMBER, fake.deps);
    const merge = fake.calls.findIndex((call) => call.startsWith('github.mergeSquash('));
    const deletion = fake.calls.indexOf(`github.deleteRemoteBranch(${BRANCH})`);
    const deploy = fake.calls.indexOf('machine.runDeploy()');
    expect(deletion).toBeGreaterThan(merge);
    expect(deploy).toBeGreaterThan(deletion);
  });

  it('warns on a rejected deletion and still deploys and exits 0', async () => {
    const world = greenWorld();
    world.deleteBranchError = 'Reference does not exist';
    const fake = createFakeShipDeps(world);
    const report = await runShip(PULL_REQUEST_NUMBER, fake.deps);
    expect(report.warnings).toEqual([
      `Warning: could not delete the remote branch ${BRANCH}: Reference does not exist.`,
    ]);
    expect(fake.callsTo('machine.runDeploy')).toHaveLength(1);
    expect(exitCodeOf(report)).toBe(0);
  });

  it('does not delete again on a resumed run', async () => {
    const world = greenWorld();
    world.pullRequest = openPullRequest({ state: 'MERGED', mergeCommitSha: MERGE_SHA });
    const fake = createFakeShipDeps(world);
    await runShip(PULL_REQUEST_NUMBER, fake.deps);
    expect(fake.callsTo('github.deleteRemoteBranch')).toEqual([]);
  });
});
