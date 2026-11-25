import { describe, expect, it } from 'vitest';

import { createFakeShipDeps } from './fakeShipDeps';

describe('createFakeShipDeps', () => {
  it('records every call in order', async () => {
    const fake = createFakeShipDeps({ signedIn: true, vercelLinked: true });
    await fake.deps.github.assertSignedIn();
    fake.deps.machine.vercelLinked();
    await fake.deps.git.fetchMain();
    expect(fake.calls).toEqual([
      'github.assertSignedIn()',
      'machine.vercelLinked()',
      'git.fetchMain()',
    ]);
  });

  it('advances the clock when waiting', async () => {
    const fake = createFakeShipDeps({});
    const start = fake.deps.clock.now();
    await fake.deps.clock.wait(30_000);
    expect(fake.deps.clock.now()).toBe(start + 30_000);
  });

  it('throws on a method the test did not set up', async () => {
    const fake = createFakeShipDeps({});
    await expect(fake.deps.github.mergeSquash(1, 'abc')).rejects.toThrow(
      'unexpected call: github.mergeSquash'
    );
    expect(() => fake.deps.machine.vercelLinked()).toThrow('unexpected call: machine.vercelLinked');
  });

  it('throws when one method is read 10,000 times', async () => {
    const fake = createFakeShipDeps({ localCi: {} });
    for (let i = 0; i < 10_000; i += 1) await fake.deps.github.readLocalCi('abc');
    await expect(fake.deps.github.readLocalCi('abc')).rejects.toThrow('too many calls');
  });

  it('runs a hook before a method answers', async () => {
    const fake = createFakeShipDeps({
      localCi: {},
      hooks: {
        'github.readLocalCi': (count, world) => {
          if (count === 3) world.localCi = { abc: { state: 'success', description: '' } };
        },
      },
    });
    const answers = [];
    for (let i = 0; i < 3; i += 1) answers.push(await fake.deps.github.readLocalCi('abc'));
    expect(answers.map((answer) => answer?.state)).toEqual([undefined, undefined, 'success']);
  });
});
