import { describe, expect, it } from 'vitest';

import { exitCodeOf } from './formatShipReport';
import { runShip } from './runShip';
import { createFakeShipDeps, type FakeWorld } from './testing/fakeShipDeps';
import {
  greenWorld,
  MERGE_SHA,
  openPullRequest,
  OTHER_SHA,
  PULL_REQUEST_NUMBER,
} from './testing/greenWorld';

async function shipWith(change: (world: FakeWorld) => void) {
  const world = greenWorld();
  change(world);
  const fake = createFakeShipDeps(world);
  const report = await runShip(PULL_REQUEST_NUMBER, fake.deps);
  return { fake, report, world };
}

function stopOf(report: Awaited<ReturnType<typeof shipWith>>['report']) {
  if (report.outcome.kind !== 'stopped') throw new Error('expected a stop');
  return report.outcome.stop;
}

describe('runShip stops after the merge', () => {
  it('stops at Supabase check on a failed conclusion, with the merge commit and no deploy', async () => {
    const { fake, report } = await shipWith((world) => {
      world.supabase = { [MERGE_SHA]: { status: 'completed', conclusion: 'failure' } };
    });
    expect(stopOf(report).step).toBe('Supabase check');
    expect(stopOf(report).reason).toBe('Supabase Preview on def5678 finished as failure.');
    expect(report.mergeCommit).toBe(MERGE_SHA);
    expect(fake.callsTo('machine.runDeploy')).toEqual([]);
    expect(exitCodeOf(report)).toBe(1);
  });

  it('stops when the check never appears and points to the migrations doc', async () => {
    const { fake, report } = await shipWith((world) => {
      world.supabase = {};
    });
    expect(stopOf(report).reason).toBe(
      'Supabase Preview has not reported on def5678 after 10 minutes.'
    );
    expect(stopOf(report).next).toContain('docs/DATABASE_MIGRATIONS.md');
    expect(fake.callsTo('machine.runDeploy')).toEqual([]);
  });

  it('stops when the check is reported but never completed, naming its status', async () => {
    const { fake, report } = await shipWith((world) => {
      world.supabase = { [MERGE_SHA]: { status: 'queued', conclusion: '' } };
    });
    expect(stopOf(report).reason).toBe(
      'Supabase Preview on def5678 was still queued after 10 minutes.'
    );
    expect(fake.callsTo('machine.runDeploy')).toEqual([]);
  });

  it('stops at deploy naming the newer commit when main moved, with no deploy call', async () => {
    const { fake, report } = await shipWith((world) => {
      world.mainSha = OTHER_SHA;
    });
    expect(stopOf(report).step).toBe('deploy');
    expect(stopOf(report).reason).toContain('origin/main is 9999999');
    expect(fake.callsTo('machine.runDeploy')).toEqual([]);
  });

  it('stops at deploy with the output when the deploy exits non-zero', async () => {
    const { report } = await shipWith((world) => {
      world.deploy = {
        exitCode: 1,
        output: 'local-ci is not green\n',
        published: undefined,
        version: undefined,
      };
    });
    expect(stopOf(report).step).toBe('deploy');
    expect(stopOf(report).reason).toBe('yarn deploy:website stopped:\nlocal-ci is not green');
    expect(exitCodeOf(report)).toBe(1);
  });

  it('stops at merge with gh’s message and runs nothing after', async () => {
    const { fake, report } = await shipWith((world) => {
      world.mergeResult = { error: 'Head branch was modified' };
    });
    expect(stopOf(report).step).toBe('merge');
    expect(stopOf(report).reason).toContain('Head branch was modified');
    expect(fake.callsTo('github.readSupabaseCheck')).toEqual([]);
    expect(fake.callsTo('machine.runDeploy')).toEqual([]);
    expect(fake.callsTo('github.deleteRemoteBranch')).toEqual([]);
  });

  it('stops on a closed pull request before anything else is called', async () => {
    const { fake, report } = await shipWith((world) => {
      world.pullRequest = openPullRequest({ state: 'CLOSED' });
    });
    expect(stopOf(report).step).toBe('checks before the merge');
    expect(fake.calls.some((call) => /localCi|mergeSquash|runDeploy|runCiLocal/i.test(call))).toBe(
      false
    );
  });
});

describe('runShip resumes a merged pull request', () => {
  it('makes no merge call and goes to the Supabase wait and the deploy', async () => {
    const { fake, report } = await shipWith((world) => {
      world.pullRequest = openPullRequest({ state: 'MERGED', mergeCommitSha: MERGE_SHA });
    });
    expect(report.outcome.kind).toBe('published');
    expect(report.resumed).toBe(true);
    expect(report.mergeCommit).toBe(MERGE_SHA);
    expect(fake.callsTo('github.mergeSquash')).toEqual([]);
    expect(fake.callsTo('machine.runCiLocal')).toEqual([]);
    expect(fake.callsTo('github.readLocalCi')).toEqual([]);
    expect(fake.logs).toContain(
      'Pull request 123 is already merged (def5678); continuing at the Supabase check.'
    );
    expect(fake.logs.filter((line) => line.startsWith('== '))).toEqual([
      '== 1/5 checks before the merge',
      '== 4/5 Supabase check',
      '== 5/5 deploy',
    ]);
  });

  it('merges once across a stop and the run that follows it', async () => {
    const world = greenWorld();
    world.supabase = { [MERGE_SHA]: { status: 'completed', conclusion: 'failure' } };
    const fake = createFakeShipDeps(world);
    const first = await runShip(PULL_REQUEST_NUMBER, fake.deps);
    expect(first.outcome.kind).toBe('stopped');

    world.supabase = { [MERGE_SHA]: { status: 'completed', conclusion: 'success' } };
    const second = await runShip(PULL_REQUEST_NUMBER, fake.deps);
    expect(second.outcome.kind).toBe('published');
    expect(fake.callsTo('github.mergeSquash')).toHaveLength(1);
    expect(fake.callsTo('machine.runDeploy')).toHaveLength(1);
  });

  it('stops at the deploy naming the newer commit when main moved since the merge', async () => {
    const { fake, report } = await shipWith((world) => {
      world.pullRequest = openPullRequest({ state: 'MERGED', mergeCommitSha: MERGE_SHA });
      world.mainSha = OTHER_SHA;
    });
    expect(stopOf(report).reason).toContain('origin/main is 9999999');
    expect(fake.callsTo('machine.runDeploy')).toEqual([]);
  });
});
