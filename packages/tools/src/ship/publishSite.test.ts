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
      value: { commit: 'def5678', url: 'https://redzone-xxxx.vercel.app', version: 'v1.5.0' },
    });
    expect(fake.calls).toEqual([
      'git.fetchMain()',
      'git.mainSha()',
      'git.headSha()',
      'machine.runDeploy()',
    ]);
  });

  it('says see the output above when the deploy printed no Published line', async () => {
    const world = greenWorld();
    world.deploy = { exitCode: 0, output: 'ok', published: undefined, version: undefined };
    const fake = createFakeShipDeps(world);
    expect(await publishSite(MERGE_SHA, 123, fake.deps)).toEqual({
      ok: true,
      value: { commit: 'def5678', url: 'see the output above', version: undefined },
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
    world.deploy = {
      exitCode: 1,
      output: `${lines.join('\n')}\n`,
      published: undefined,
      version: undefined,
    };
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

  it('stops at release, with the finishing command and no second deploy, when the release step failed after the upload', async () => {
    const world = greenWorld();
    world.deploy = {
      exitCode: 3,
      output:
        'Published def5678: https://redzone-xxxx.vercel.app\nThe site is published, but the release is not recorded.\n  Step      push\n',
      published: { shortSha: 'def5678', url: 'https://redzone-xxxx.vercel.app' },
      version: undefined,
    };
    const fake = createFakeShipDeps(world);

    const result = await publishSite(MERGE_SHA, 123, fake.deps);

    expect(result).toEqual({
      ok: false,
      stop: {
        step: 'release',
        reason: expect.stringContaining('The site is published, but the release is not recorded.'),
        next: `yarn release --commit ${MERGE_SHA} --url https://redzone-xxxx.vercel.app`,
      },
    });
    expect(fake.callsTo('machine.runDeploy')).toHaveLength(1);
  });

  it('keeps any other non-zero exit as the deploy stop even after a Published line', async () => {
    const world = greenWorld();
    world.deploy = {
      exitCode: 1,
      output: 'Published def5678: https://x\n',
      published: { shortSha: 'def5678', url: 'https://x' },
      version: undefined,
    };
    const fake = createFakeShipDeps(world);

    const result = await publishSite(MERGE_SHA, 123, fake.deps);

    expect(result).toMatchObject({ ok: false, stop: { step: 'deploy' } });
  });

  describe('the checkout that runs the deploy', () => {
    it('fast-forwards a main checkout that is behind, then deploys', async () => {
      const world = greenWorld();
      world.checkoutSha = OTHER_SHA;
      world.changedFiles = ['scripts/deployWebsite.sh'];
      const fake = createFakeShipDeps(world);
      const result = await publishSite(MERGE_SHA, 123, fake.deps);
      expect(result.ok).toBe(true);
      expect(fake.callsTo('git.fastForwardToMain')).toHaveLength(1);
      expect(world.checkoutSha).toBe(MERGE_SHA);
      expect(fake.calls.indexOf('git.fastForwardToMain()')).toBeLessThan(
        fake.calls.indexOf('machine.runDeploy()')
      );
    });

    it('changes nothing when the checkout is already at the merge commit', async () => {
      const fake = createFakeShipDeps(greenWorld());
      await publishSite(MERGE_SHA, 123, fake.deps);
      expect(fake.callsTo('git.fastForwardToMain')).toEqual([]);
      expect(fake.callsTo('git.currentBranch')).toEqual([]);
    });

    it('stops without deploying when the checkout is on another branch', async () => {
      const world = greenWorld();
      world.checkoutSha = OTHER_SHA;
      world.checkoutBranch = 'feature/x';
      const fake = createFakeShipDeps(world);
      const result = await publishSite(MERGE_SHA, 123, fake.deps);
      expect(result).toMatchObject({
        ok: false,
        stop: { step: 'deploy', reason: expect.stringContaining('feature/x') },
      });
      expect(fake.callsTo('git.fastForwardToMain')).toEqual([]);
      expect(fake.callsTo('machine.runDeploy')).toEqual([]);
    });

    it('stops without deploying when the fast-forward fails', async () => {
      const world = greenWorld();
      world.checkoutSha = OTHER_SHA;
      world.failures = { 'git.fastForwardToMain': 'local changes would be overwritten' };
      const fake = createFakeShipDeps(world);
      const result = await publishSite(MERGE_SHA, 123, fake.deps);
      expect(result).toEqual({
        ok: false,
        stop: {
          step: 'deploy',
          reason:
            'The checkout is behind origin/main and could not be fast-forwarded: local changes would be overwritten',
          next: 'Update the main checkout (git pull --ff-only), then yarn ship 123 again (the merge is done and is not repeated).',
        },
      });
      expect(fake.callsTo('machine.runDeploy')).toEqual([]);
    });

    it('stops without deploying when the merge changed yarn.lock', async () => {
      const world = greenWorld();
      world.checkoutSha = OTHER_SHA;
      world.changedFiles = ['packages/website/package.json', 'yarn.lock'];
      const fake = createFakeShipDeps(world);
      const result = await publishSite(MERGE_SHA, 123, fake.deps);
      expect(result).toMatchObject({
        ok: false,
        stop: { step: 'deploy', next: expect.stringContaining('yarn install') },
      });
      expect(fake.callsTo('machine.runDeploy')).toEqual([]);
    });
  });
});
