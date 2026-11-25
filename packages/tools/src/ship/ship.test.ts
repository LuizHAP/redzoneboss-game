import { describe, expect, it, vi } from 'vitest';

import { runShipCommand } from './ship';
import { createFakeShipDeps } from './testing/fakeShipDeps';
import { greenWorld, MERGE_SHA, openPullRequest } from './testing/greenWorld';

const USAGE =
  'Usage: yarn ship <pull request number>\n  Merges the pull request (squash) and publishes the site. Example: yarn ship 123';

function io() {
  return { out: vi.fn(), err: vi.fn() };
}

describe('runShipCommand', () => {
  it.each([undefined, 'abc', '0', '#123'])(
    'prints the usage line to stderr, exits 2 and builds no deps for %j',
    async (argument) => {
      const { out, err } = io();
      const createDeps = vi.fn();
      expect(await runShipCommand(argument, createDeps, { out, err })).toBe(2);
      expect(err).toHaveBeenCalledWith(USAGE);
      expect(out).not.toHaveBeenCalled();
      expect(createDeps).not.toHaveBeenCalled();
    }
  );

  it('exits 0 and prints the report after a blank line when published', async () => {
    const { out, err } = io();
    const fake = createFakeShipDeps(greenWorld());
    expect(await runShipCommand('123', async () => fake.deps, { out, err })).toBe(0);
    expect(out.mock.calls.map((call) => call[0])).toContain('');
    expect(out.mock.calls.at(-1)?.[0]).toMatch(/^Shipped\./);
    expect(err).not.toHaveBeenCalled();
  });

  it('exits 1 on a stop', async () => {
    const { out, err } = io();
    const world = greenWorld();
    world.pullRequest = openPullRequest({ state: 'CLOSED', mergeCommitSha: MERGE_SHA });
    const fake = createFakeShipDeps(world);
    expect(await runShipCommand('123', async () => fake.deps, { out, err })).toBe(1);
    expect(out.mock.calls.at(-1)?.[0]).toMatch(/^Stopped at: checks before the merge/);
  });

  it('prints the error and exits 1 when the deps cannot be built', async () => {
    const { out, err } = io();
    const createDeps = async () => {
      throw new Error('yarn ship runs inside the repository');
    };
    expect(await runShipCommand('123', createDeps, { out, err })).toBe(1);
    expect(err).toHaveBeenCalledWith('yarn ship runs inside the repository');
    expect(out).not.toHaveBeenCalled();
  });
});
