import { describe, expect, it } from 'vitest';

import { formatShipReport } from './formatShipReport';
import { runShip } from './runShip';
import { createFakeShipDeps, type FakeWorld } from './testing/fakeShipDeps';
import { greenWorld, MERGE_SHA, PULL_REQUEST_NUMBER } from './testing/greenWorld';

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

describe('runShip turns a thrown error into a stop', () => {
  it('before the merge, saying the merge call was not made', async () => {
    const { fake, report } = await shipWith((world) => {
      world.failures = { 'github.commitsBehindBase': 'HTTP 502' };
    });
    expect(stopOf(report)).toEqual({
      step: 'checks before the merge',
      reason: 'Unexpected error: HTTP 502.',
      next: 'The merge call was not made. Fix the cause and run yarn ship 123 again.',
    });
    expect(report.mergeCommit).toBe('not merged');
    expect(fake.callsTo('github.mergeSquash')).toEqual([]);
  });

  it('during the local-ci step, before the merge', async () => {
    const { report } = await shipWith((world) => {
      world.failures = { 'github.readLocalCi': 'HTTP 500' };
    });
    expect(stopOf(report).step).toBe('local-ci');
    expect(stopOf(report).next).toContain('The merge call was not made.');
  });

  it('during the Supabase poll after the merge, with the merge commit and the resume hint', async () => {
    const { fake, report } = await shipWith((world) => {
      world.failures = { 'github.readSupabaseCheck': 'HTTP 502' };
    });
    expect(stopOf(report)).toEqual({
      step: 'Supabase check',
      reason: 'Unexpected error: HTTP 502.',
      next: 'Pull request 123 is already merged (def5678). Run yarn ship 123 again; it resumes at the Supabase check.',
    });
    expect(report.mergeCommit).toBe(MERGE_SHA);
    expect(formatShipReport(report)).toContain('Merge commit  def5678');
    expect(fake.callsTo('machine.runDeploy')).toEqual([]);
  });

  it('during the deploy, with the merge commit', async () => {
    const { report } = await shipWith((world) => {
      world.failures = { 'machine.runDeploy': 'spawn failed' };
    });
    expect(stopOf(report).step).toBe('deploy');
    expect(report.mergeCommit).toBe(MERGE_SHA);
    expect(stopOf(report).next).toContain('is already merged (def5678)');
  });
});
