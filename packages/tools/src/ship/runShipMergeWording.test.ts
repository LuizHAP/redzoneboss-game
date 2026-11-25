import { describe, expect, it } from 'vitest';

import { formatShipReport } from './formatShipReport';
import { runShip } from './runShip';
import { createFakeShipDeps, type FakeWorld } from './testing/fakeShipDeps';
import { greenWorld, PULL_REQUEST_NUMBER } from './testing/greenWorld';

async function shipWith(change: (world: FakeWorld) => void) {
  const world = greenWorld();
  change(world);
  const fake = createFakeShipDeps(world);
  const report = await runShip(PULL_REQUEST_NUMBER, fake.deps);
  return { fake, report, text: formatShipReport(report) };
}

describe('the report around the merge call', () => {
  it('says merged, commit not read, and the resume hint when the commit cannot be read', async () => {
    const { report, text } = await shipWith((world) => {
      world.mergeCommitHiddenReads = 1000;
    });
    expect(report.mergeCommit).toBe('merged (commit not read)');
    expect(text).not.toContain('not merged');
    expect(text).toContain('Merge commit  merged (commit not read)');
    expect(text).toContain('was merged, but GitHub did not report its merge commit');
    expect(text).toContain('yarn ship 123 again; it resumes at the Supabase check');
  });

  it('does not claim nothing was merged when the merge call failed', async () => {
    const { report, text } = await shipWith((world) => {
      world.mergeResult = { error: 'Head branch was modified' };
    });
    expect(report.mergeCommit).toBe('not confirmed');
    expect(text).not.toContain('Nothing was merged');
    expect(text).not.toContain('not merged');
    expect(text).toContain(
      "The merge call failed. Run yarn ship 123 again: it checks the pull request's state and resumes or retries safely."
    );
  });
});
