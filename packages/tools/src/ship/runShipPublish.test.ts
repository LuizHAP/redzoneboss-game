import { describe, expect, it } from 'vitest';

import { exitCodeOf } from './formatShipReport';
import { runShip } from './runShip';
import { createFakeShipDeps } from './testing/fakeShipDeps';
import { greenWorld, MERGE_SHA, PULL_REQUEST_NUMBER } from './testing/greenWorld';

describe('runShip with a green local-ci', () => {
  it('merges, waits for Supabase, then deploys once, in that order', async () => {
    const fake = createFakeShipDeps(greenWorld());
    const report = await runShip(PULL_REQUEST_NUMBER, fake.deps);

    const order = ['mergeSquash', 'readSupabaseCheck', 'mainSha', 'runDeploy'].map((name) =>
      fake.calls.findIndex((call) => call.includes(`.${name}(`))
    );
    expect(order.every((index) => index >= 0)).toBe(true);
    expect(order).toEqual([...order].sort((a, b) => a - b));
    expect(fake.callsTo('github.mergeSquash')).toHaveLength(1);
    expect(fake.callsTo('machine.runDeploy')).toHaveLength(1);
    expect(report.outcome).toEqual({
      kind: 'published',
      commit: 'def5678',
      url: 'https://redzone-xxxx.vercel.app',
      version: 'v1.5.0',
    });
    expect(report.mergeCommit).toBe(MERGE_SHA);
    expect(exitCodeOf(report)).toBe(0);
  });

  it('exits 1 on a release stop and does not deploy again', async () => {
    const world = greenWorld();
    world.deploy = {
      exitCode: 3,
      output:
        'Published def5678: https://redzone-xxxx.vercel.app\nThe site is published, but the release is not recorded.\n',
      published: { shortSha: 'def5678', url: 'https://redzone-xxxx.vercel.app' },
      version: undefined,
    };
    const fake = createFakeShipDeps(world);

    const report = await runShip(PULL_REQUEST_NUMBER, fake.deps);

    expect(report.outcome).toMatchObject({ kind: 'stopped', stop: { step: 'release' } });
    expect(exitCodeOf(report)).toBe(1);
    expect(fake.callsTo('machine.runDeploy')).toHaveLength(1);
  });

  it('passes the head it tested to the merge', async () => {
    const fake = createFakeShipDeps(greenWorld());
    await runShip(PULL_REQUEST_NUMBER, fake.deps);
    expect(fake.callsTo('github.mergeSquash')[0]).toMatch(/^github\.mergeSquash\(123,abc1234/);
  });

  it('waits for a pending Supabase check and deploys only after it passed', async () => {
    const world = greenWorld();
    world.supabase = {};
    world.hooks = {
      'github.readSupabaseCheck': (count, current) => {
        if (count === 3) {
          current.supabase = { [MERGE_SHA]: { status: 'completed', conclusion: 'success' } };
        }
      },
    };
    const fake = createFakeShipDeps(world);
    const report = await runShip(PULL_REQUEST_NUMBER, fake.deps);

    expect(fake.callsTo('github.readSupabaseCheck')).toHaveLength(3);
    expect(fake.logs.some((line) => line.includes('Waiting for the Supabase Preview check'))).toBe(
      true
    );
    const lastRead = fake.calls.lastIndexOf(fake.callsTo('github.readSupabaseCheck')[2]!);
    expect(fake.calls.findIndex((call) => call.startsWith('machine.runDeploy('))).toBeGreaterThan(
      lastRead
    );
    expect(exitCodeOf(report)).toBe(0);
  });

  it('prints a header line per step', async () => {
    const fake = createFakeShipDeps(greenWorld());
    await runShip(PULL_REQUEST_NUMBER, fake.deps);
    const headers = fake.logs.filter((line) => line.startsWith('== '));
    expect(headers).toEqual([
      '== 1/5 checks before the merge',
      '== 2/5 local-ci',
      '== 3/5 merge',
      '== 4/5 Supabase check',
      '== 5/5 deploy',
    ]);
  });
});
