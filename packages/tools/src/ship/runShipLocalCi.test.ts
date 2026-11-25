import { describe, expect, it } from 'vitest';

import { exitCodeOf } from './formatShipReport';
import { LOCAL_CI_WAIT_LIMIT_MS } from './limits';
import { runShip } from './runShip';
import { createFakeShipDeps, type FakeWorld } from './testing/fakeShipDeps';
import {
  greenWorld,
  HEAD_SHA,
  openPullRequest,
  OTHER_SHA,
  PULL_REQUEST_NUMBER,
} from './testing/greenWorld';

async function shipWith(change: (world: FakeWorld) => void) {
  const world = greenWorld();
  change(world);
  const fake = createFakeShipDeps(world);
  const report = await runShip(PULL_REQUEST_NUMBER, fake.deps);
  return { fake, report };
}

function stopOf(report: Awaited<ReturnType<typeof shipWith>>['report']) {
  if (report.outcome.kind !== 'stopped') throw new Error('expected a stop');
  return report.outcome.stop;
}

const green = { state: 'success', description: 'Passed' } as const;

describe('runShip and the head’s local-ci', () => {
  it.each(['failure', 'error'] as const)(
    'stops on %s with no merge and no ci:local, naming state and description',
    async (state) => {
      const { fake, report } = await shipWith((world) => {
        world.localCi = {
          [HEAD_SHA]: { state, description: 'Failed at: Run Tests: @endzone/league' },
        };
      });
      expect(stopOf(report)).toEqual({
        step: 'local-ci',
        reason: `local-ci on abc1234 is ${state}: Failed at: Run Tests: @endzone/league.`,
        next: 'Fix the branch, then run yarn ci:local abc1234 or yarn ship 123 again.',
      });
      expect(fake.callsTo('github.mergeSquash')).toEqual([]);
      expect(fake.callsTo('machine.runCiLocal')).toEqual([]);
      expect(exitCodeOf(report)).toBe(1);
    }
  );

  it('waits for pending, starts no ci:local, and merges when it turns success', async () => {
    const { fake, report } = await shipWith((world) => {
      world.localCi = { [HEAD_SHA]: { state: 'pending', description: 'Running' } };
      world.hooks = {
        'github.readLocalCi': (count, current) => {
          if (count === 4) current.localCi = { [HEAD_SHA]: green };
        },
      };
    });
    expect(report.outcome.kind).toBe('published');
    expect(fake.callsTo('machine.runCiLocal')).toEqual([]);
    expect(fake.callsTo('github.mergeSquash')).toHaveLength(1);
    expect(fake.logs).toContain(
      'Waiting for local-ci on abc1234 (pending; a run takes 10 to 15 minutes).'
    );
  });

  it('stops when a pending local-ci turns failure', async () => {
    const { fake, report } = await shipWith((world) => {
      world.localCi = { [HEAD_SHA]: { state: 'pending', description: 'Running' } };
      world.hooks = {
        'github.readLocalCi': (count, current) => {
          if (count === 2) {
            current.localCi = { [HEAD_SHA]: { state: 'failure', description: 'Failed at: Lint' } };
          }
        },
      };
    });
    expect(stopOf(report).reason).toBe('local-ci on abc1234 is failure: Failed at: Lint.');
    expect(fake.callsTo('github.mergeSquash')).toEqual([]);
  });

  it('stops when pending lasts past 30 minutes', async () => {
    const { fake, report } = await shipWith((world) => {
      world.localCi = { [HEAD_SHA]: { state: 'pending', description: 'Running' } };
    });
    expect(stopOf(report)).toEqual({
      step: 'local-ci',
      reason: 'local-ci on abc1234 was still pending after 30 minutes.',
      next: 'Check the run that posted it, then yarn ship 123 again.',
    });
    expect(fake.callsTo('github.mergeSquash')).toEqual([]);
    expect(fake.deps.clock.now()).toBe(LOCAL_CI_WAIT_LIMIT_MS);
  });

  it('runs ci:local once when there is no status, then merges on success', async () => {
    const { fake, report } = await shipWith((world) => {
      world.localCi = {};
      world.onRunCiLocal = (sha, current) => {
        current.localCi = { [sha]: green };
        return { exitCode: 0 };
      };
    });
    expect(report.outcome.kind).toBe('published');
    expect(fake.callsTo('machine.runCiLocal')).toEqual([`machine.runCiLocal(${HEAD_SHA})`]);
    expect(fake.logs).toContain(
      'No local-ci on abc1234. Running yarn ci:local abc1234; it takes about 10 to 15 minutes.'
    );
  });

  it('counts a green status on an older commit as missing', async () => {
    const { fake, report } = await shipWith((world) => {
      world.localCi = { [OTHER_SHA]: green };
      world.onRunCiLocal = (sha, current) => {
        current.localCi = { ...current.localCi, [sha]: green };
        return { exitCode: 0 };
      };
    });
    expect(report.outcome.kind).toBe('published');
    expect(fake.callsTo('machine.runCiLocal')).toHaveLength(1);
  });

  it('merges only when the status read after ci:local is success', async () => {
    const { fake, report } = await shipWith((world) => {
      world.localCi = {};
      world.onRunCiLocal = () => ({ exitCode: 0 });
    });
    expect(stopOf(report)).toEqual({
      step: 'local-ci',
      reason: 'yarn ci:local ended but local-ci on abc1234 is none.',
      next: 'Check that the branch is on GitHub, then yarn ship 123 again.',
    });
    expect(fake.callsTo('github.mergeSquash')).toEqual([]);
  });

  it('stops with the posted description when ci:local fails, and does not run it again', async () => {
    const { fake, report } = await shipWith((world) => {
      world.localCi = {};
      world.onRunCiLocal = (sha, current) => {
        current.localCi = { [sha]: { state: 'failure', description: 'Failed at: Run Tests' } };
        return { exitCode: 1 };
      };
    });
    expect(stopOf(report)).toEqual({
      step: 'local-ci',
      reason: 'yarn ci:local abc1234 failed: Failed at: Run Tests.',
      next: 'Fix the failure, then run yarn ship 123 again. ci:local is not run again by this command.',
    });
    expect(fake.callsTo('machine.runCiLocal')).toHaveLength(1);
    expect(fake.callsTo('github.mergeSquash')).toEqual([]);
  });

  it('falls back to the exit code when ci:local posted nothing', async () => {
    const { report } = await shipWith((world) => {
      world.localCi = {};
      world.onRunCiLocal = () => ({ exitCode: 3 });
    });
    expect(stopOf(report).reason).toBe('yarn ci:local abc1234 failed: exit code 3.');
  });

  it('makes no merge call when the head moves during the wait', async () => {
    const { fake, report } = await shipWith((world) => {
      world.localCi = { [HEAD_SHA]: { state: 'pending', description: 'Running' } };
      world.hooks = {
        'github.readPullRequest': (count, current) => {
          if (count === 3) current.pullRequest = openPullRequest({ headSha: OTHER_SHA });
        },
      };
    });
    expect(stopOf(report)).toEqual({
      step: 'local-ci',
      reason:
        'The head moved from abc1234 to 9999999 while waiting; the green local-ci is for the older head.',
      next: 'Run yarn ship 123 again.',
    });
    expect(fake.callsTo('github.mergeSquash')).toEqual([]);
  });

  it('makes no merge call when the head moves during the ci:local run', async () => {
    const { fake, report } = await shipWith((world) => {
      world.localCi = {};
      world.onRunCiLocal = (sha, current) => {
        current.localCi = { [sha]: green };
        current.pullRequest = openPullRequest({ headSha: OTHER_SHA });
        return { exitCode: 0 };
      };
    });
    expect(stopOf(report).reason).toContain('The head moved from abc1234 to 9999999');
    expect(fake.callsTo('github.mergeSquash')).toEqual([]);
  });

  it('waits for another ci:local and starts none while it runs', async () => {
    const { fake, report } = await shipWith((world) => {
      world.localCi = {};
      world.runningCiLocal = { commandLine: '4242 bash scripts/ciLocal.sh 1111111' };
      world.hooks = {
        'machine.findRunningCiLocal': (count, current) => {
          if (count === 3) current.runningCiLocal = null;
        },
      };
      world.onRunCiLocal = (sha, current) => {
        current.localCi = { [sha]: green };
        return { exitCode: 0 };
      };
    });
    expect(report.outcome.kind).toBe('published');
    const firstRun = fake.calls.findIndex((call) => call.startsWith('machine.runCiLocal('));
    const lastFind = fake.calls.lastIndexOf('machine.findRunningCiLocal()');
    expect(firstRun).toBeGreaterThan(lastFind);
    expect(fake.callsTo('machine.runCiLocal')).toHaveLength(1);
    expect(fake.logs).toContain(
      'Waiting for the yarn ci:local running on this machine: 4242 bash scripts/ciLocal.sh 1111111.'
    );
  });

  it('starts no ci:local when the other run posts this head’s status', async () => {
    const { fake, report } = await shipWith((world) => {
      world.localCi = {};
      world.runningCiLocal = { commandLine: '4242 bash scripts/ciLocal.sh abc1234' };
      world.hooks = {
        'github.readLocalCi': (count, current) => {
          if (count === 3) current.localCi = { [HEAD_SHA]: green };
        },
      };
    });
    expect(report.outcome.kind).toBe('published');
    expect(fake.callsTo('machine.runCiLocal')).toEqual([]);
  });

  it('stops naming the running command line when the machine stays busy', async () => {
    const { fake, report } = await shipWith((world) => {
      world.localCi = {};
      world.runningCiLocal = { commandLine: '4242 bash scripts/ciLocal.sh 1111111' };
    });
    expect(stopOf(report)).toEqual({
      step: 'local-ci',
      reason: 'yarn ci:local stayed busy for 30 minutes: 4242 bash scripts/ciLocal.sh 1111111.',
      next: 'Wait for it to end, then yarn ship 123 again.',
    });
    expect(fake.callsTo('machine.runCiLocal')).toEqual([]);
    expect(fake.callsTo('github.mergeSquash')).toEqual([]);
  });
});
