import { describe, expect, it } from 'vitest';

import { publishSite } from './publishSite';
import { createFakeShipDeps } from './testing/fakeShipDeps';
import { greenWorld, MERGE_SHA, OTHER_SHA } from './testing/greenWorld';

describe('publishSite', () => {
  it('fetches main, checks it, deploys and returns the published commit and address', async () => {
    const fake = createFakeShipDeps(greenWorld());
    const result = await publishSite(MERGE_SHA, 123, fake.deps);
    expect(result).toEqual({
      ok: true,
      value: { commit: 'def5678', url: 'https://redzone-xxxx.vercel.app' },
    });
    expect(fake.calls).toEqual(['git.fetchMain()', 'git.mainSha()', 'machine.runDeploy()']);
  });

  it('says see the output above when the deploy printed no Published line', async () => {
    const world = greenWorld();
    world.deploy = { exitCode: 0, output: 'ok', published: undefined };
    const fake = createFakeShipDeps(world);
    expect(await publishSite(MERGE_SHA, 123, fake.deps)).toEqual({
      ok: true,
      value: { commit: 'def5678', url: 'see the output above' },
    });
  });

  it('stops at deploy without deploying when main moved', async () => {
    const world = greenWorld();
    world.mainSha = OTHER_SHA;
    const fake = createFakeShipDeps(world);
    const result = await publishSite(MERGE_SHA, 123, fake.deps);
    expect(result).toEqual({
      ok: false,
      stop: {
        step: 'deploy',
        reason: 'main moved: origin/main is 9999999, not the merge commit def5678.',
        next: 'That commit has its own Supabase and local-ci state; read it, then run yarn deploy:website.',
      },
    });
    expect(fake.callsTo('machine.runDeploy')).toEqual([]);
  });

  it('stops at deploy with the last 10 lines of a refused deploy', async () => {
    const lines = Array.from({ length: 15 }, (_, index) => `line ${index + 1}`);
    const world = greenWorld();
    world.deploy = { exitCode: 1, output: `${lines.join('\n')}\n`, published: undefined };
    const fake = createFakeShipDeps(world);
    const result = await publishSite(MERGE_SHA, 123, fake.deps);
    expect(result).toEqual({
      ok: false,
      stop: {
        step: 'deploy',
        reason: `yarn deploy:website stopped:\n${lines.slice(5).join('\n')}`,
        next: 'Fix what it says, then yarn ship 123 again (the merge is done and is not repeated).',
      },
    });
  });
});
