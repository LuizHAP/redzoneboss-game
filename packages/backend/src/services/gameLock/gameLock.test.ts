import { describe, expect, it } from 'vitest';

import { withGameLock } from './gameLock';

const tick = () => new Promise((resolve) => setTimeout(resolve, 5));

describe('withGameLock', () => {
  it('runs the calls for one game one at a time, in order', async () => {
    const events: string[] = [];
    const step = (name: string) => async () => {
      events.push(`${name} start`);
      await tick();
      events.push(`${name} end`);
      return name;
    };

    const results = await Promise.all([
      withGameLock('g1', step('a')),
      withGameLock('g1', step('b')),
    ]);

    expect(results).toEqual(['a', 'b']);
    expect(events).toEqual(['a start', 'a end', 'b start', 'b end']);
  });

  it('lets different games run at the same time', async () => {
    const events: string[] = [];
    const step = (name: string) => async () => {
      events.push(`${name} start`);
      await tick();
      events.push(`${name} end`);
    };

    await Promise.all([withGameLock('g1', step('a')), withGameLock('g2', step('b'))]);

    expect(events.slice(0, 2)).toEqual(['a start', 'b start']);
  });

  it('keeps going after a call fails, and still reports the failure', async () => {
    const failed = withGameLock('g1', async () => {
      throw new Error('boom');
    });
    const next = withGameLock('g1', async () => 'next');

    await expect(failed).rejects.toThrow('boom');
    await expect(next).resolves.toBe('next');
  });
});
