import { describe, expect, it } from 'vitest';

import { LOCAL_CI_POLL_MS } from './limits';
import { resolveLocalCi } from './resolveLocalCi';
import { createFakeShipDeps } from './testing/fakeShipDeps';
import { BRANCH, greenWorld, HEAD_SHA, openPullRequest, OTHER_SHA } from './testing/greenWorld';

const green = { state: 'success', description: 'Passed' } as const;

describe('resolveLocalCi', () => {
  it('goes on at once on a green head', async () => {
    const fake = createFakeShipDeps(greenWorld());
    expect(await resolveLocalCi(openPullRequest(), fake.deps)).toEqual({
      ok: true,
      value: undefined,
    });
    expect(fake.deps.clock.now()).toBe(0);
    expect(fake.logs).toContain('local-ci on abc1234 is green.');
  });

  it('polls every 30 seconds on the clock', async () => {
    const world = greenWorld();
    world.localCi = { [HEAD_SHA]: { state: 'pending', description: '' } };
    world.hooks = {
      'github.readLocalCi': (count, current) => {
        if (count === 4) current.localCi = { [HEAD_SHA]: green };
      },
    };
    const fake = createFakeShipDeps(world);
    await resolveLocalCi(openPullRequest(), fake.deps);
    expect(fake.deps.clock.now()).toBe(3 * LOCAL_CI_POLL_MS);
  });

  it('prints the state only when it changes', async () => {
    const world = greenWorld();
    world.localCi = { [HEAD_SHA]: { state: 'pending', description: '' } };
    world.hooks = {
      'github.readLocalCi': (count, current) => {
        if (count === 4) current.localCi = { [HEAD_SHA]: green };
      },
    };
    const fake = createFakeShipDeps(world);
    await resolveLocalCi(openPullRequest(), fake.deps);
    expect(fake.logs.filter((line) => line.startsWith('local-ci on abc1234: '))).toEqual([
      'local-ci on abc1234: pending',
      'local-ci on abc1234: success',
    ]);
  });

  it('fetches the head by branch name and checks it before it runs ci:local', async () => {
    const world = greenWorld();
    world.localCi = {};
    world.onRunCiLocal = (sha, current) => {
      current.localCi = { [sha]: green };
      return { exitCode: 0 };
    };
    const fake = createFakeShipDeps(world);
    await resolveLocalCi(openPullRequest(), fake.deps);
    const fetched = fake.calls.indexOf(`git.fetchBranch(${BRANCH})`);
    const checked = fake.calls.indexOf(`git.remoteBranchSha(${BRANCH})`);
    const ran = fake.calls.indexOf(`machine.runCiLocal(${HEAD_SHA})`);
    expect(fetched).toBeGreaterThanOrEqual(0);
    expect(checked).toBeGreaterThan(fetched);
    expect(ran).toBeGreaterThan(checked);
  });

  it('stops without running ci:local when origin’s branch is not the head', async () => {
    const world = greenWorld();
    world.localCi = {};
    world.remoteBranchShas = { [BRANCH]: OTHER_SHA };
    const fake = createFakeShipDeps(world);
    const result = await resolveLocalCi(openPullRequest(), fake.deps);
    expect(result.ok === false && result.stop.reason).toContain(
      'The head moved from abc1234 to 9999999'
    );
    expect(fake.callsTo('machine.runCiLocal')).toEqual([]);
  });

  it('runs ci:local at most once per command', async () => {
    const world = greenWorld();
    world.localCi = {};
    world.onRunCiLocal = () => ({ exitCode: 0 });
    const fake = createFakeShipDeps(world);
    await resolveLocalCi(openPullRequest(), fake.deps);
    expect(fake.callsTo('machine.runCiLocal')).toHaveLength(1);
  });
});
