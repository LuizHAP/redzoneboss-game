import { beforeEach, describe, expect, it, vi } from 'vitest';
import { z } from 'zod';

import { ActionRefusal } from '../actionRefusal';
import { demoAction } from './demoAction';
import { liveChange } from '../games/liveChange';

import { DEMO_CLOSED, DEMO_INVALID } from '@game/server/demo/demoMessages';
import { closeDemoForTest } from '@game/server/testing/testDemoFlag';
import { requestAddressForTest } from '@game/server/testing/testRequestAddress';

vi.mock(
  'next/headers',
  async () => (await import('@game/server/testing/testRequestAddress')).testNextHeadersModule
);

const input = z.object({ n: z.number() });
const logged = () => vi.mocked(console.log).mock.calls.map((call) => String(call[0]));

describe('demoAction', () => {
  beforeEach(() => {
    vi.spyOn(console, 'log').mockImplementation(() => {});
    vi.spyOn(console, 'error').mockImplementation(() => {});
    requestAddressForTest('203.0.113.7');
  });

  it('answers game_closed with the closed message and runs nothing while the flag is off', async () => {
    closeDemoForTest();
    const change = vi.fn(async () => 'ran');

    const answer = await demoAction(input, change, { name: 'probe' })({ n: 1 });

    expect(answer).toEqual({ ok: false, error: 'game_closed', message: DEMO_CLOSED });
    expect(change).not.toHaveBeenCalled();
  });

  it('answers invalid_input and runs nothing for an input that does not parse', async () => {
    const change = vi.fn(async () => 'ran');

    const answer = await demoAction(input, change, { name: 'probe' })({ n: 'x' } as never);

    expect(answer).toEqual({ ok: false, error: 'invalid_input', message: DEMO_INVALID });
    expect(change).not.toHaveBeenCalled();
  });

  it('hands the change its parsed input and the visitor address, and answers its data', async () => {
    const change = vi.fn(async (value: { n: number }, context: { address: string }) => ({
      ...value,
      address: context.address,
    }));

    const answer = await demoAction(input, change, { name: 'probe' })({ n: 4 });

    expect(answer).toEqual({ ok: true, data: { n: 4, address: '203.0.113.7' } });
  });

  it('answers the failure of a refusal the change throws', async () => {
    const answer = await demoAction(
      input,
      async () => {
        throw new ActionRefusal('not_allowed', 'Not today');
      },
      { name: 'probe' }
    )({ n: 1 });

    expect(answer).toEqual({ ok: false, error: 'not_allowed', message: 'Not today' });
  });

  it('answers game_over when the engine says the game is over', async () => {
    const answer = await demoAction(
      input,
      () =>
        liveChange(async () => {
          throw new Error('Game is over');
        }),
      { name: 'probe' }
    )({ n: 1 });

    expect(answer).toMatchObject({ ok: false, error: 'game_over' });
  });

  it('answers failed for an unexpected error and logs it', async () => {
    const answer = await demoAction(
      input,
      async () => {
        throw new Error('boom');
      },
      { name: 'probe' }
    )({ n: 1 });

    expect(answer).toEqual({ ok: false, error: 'failed' });
    expect(console.error).toHaveBeenCalled();
  });

  it('writes one timing line per answer, with no address in it', async () => {
    await demoAction(input, async () => 'ok', { name: 'probe' })({ n: 1 });
    await demoAction(input, async () => 'ok', { name: 'probe' })({ n: 'x' } as never);

    const lines = logged().filter((line) => line.startsWith('[demo-action]'));
    expect(lines).toHaveLength(2);
    expect(JSON.parse(lines[0]!.replace('[demo-action] ', ''))).toEqual({
      action: 'probe',
      ms: expect.any(Number),
      outcome: 'ok',
    });
    expect(lines[1]).toContain('"outcome":"invalid_input"');
    expect(lines.join('')).not.toContain('203.0.113.7');
  });
});
