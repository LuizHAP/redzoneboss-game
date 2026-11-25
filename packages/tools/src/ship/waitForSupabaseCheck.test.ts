import { describe, expect, it } from 'vitest';

import { SUPABASE_POLL_MS, SUPABASE_WAIT_LIMIT_MS } from './limits';
import { createFakeShipDeps } from './testing/fakeShipDeps';
import { greenWorld, MERGE_SHA } from './testing/greenWorld';
import { waitForSupabaseCheck } from './waitForSupabaseCheck';

function worldWith(check?: { status: string; conclusion: string }) {
  const world = greenWorld();
  world.supabase = check === undefined ? {} : { [MERGE_SHA]: check };
  return world;
}

describe('waitForSupabaseCheck', () => {
  it.each(['success', 'skipped', 'neutral'])('passes on %s', async (conclusion) => {
    const fake = createFakeShipDeps(worldWith({ status: 'completed', conclusion }));
    expect(await waitForSupabaseCheck(MERGE_SHA, 123, fake.deps)).toEqual({
      ok: true,
      value: undefined,
    });
  });

  it('polls every 15 seconds on the clock and says what it waits for', async () => {
    const world = worldWith();
    world.hooks = {
      'github.readSupabaseCheck': (count, current) => {
        if (count === 2) current.supabase = { [MERGE_SHA]: { status: 'queued', conclusion: '' } };
        if (count === 4) {
          current.supabase = { [MERGE_SHA]: { status: 'completed', conclusion: 'success' } };
        }
      },
    };
    const fake = createFakeShipDeps(world);
    const start = fake.deps.clock.now();
    const result = await waitForSupabaseCheck(MERGE_SHA, 123, fake.deps);
    expect(result.ok).toBe(true);
    expect(fake.deps.clock.now() - start).toBe(3 * SUPABASE_POLL_MS);
    expect(fake.logs).toEqual([
      'Waiting for the Supabase Preview check on def5678 (not reported yet)',
      'Waiting for the Supabase Preview check on def5678 (queued)',
      'Waiting for the Supabase Preview check on def5678 (queued)',
      'Supabase Preview passed on def5678.',
    ]);
  });

  it('stops on a failed conclusion', async () => {
    const fake = createFakeShipDeps(worldWith({ status: 'completed', conclusion: 'failure' }));
    expect(await waitForSupabaseCheck(MERGE_SHA, 123, fake.deps)).toEqual({
      ok: false,
      stop: {
        step: 'Supabase check',
        reason: 'Supabase Preview on def5678 finished as failure.',
        next: 'The migrations did not apply. See docs/DATABASE_MIGRATIONS.md, fix main, then yarn ship 123 again.',
      },
    });
  });

  it('stops after the limit when the check never appears', async () => {
    const fake = createFakeShipDeps(worldWith());
    const result = await waitForSupabaseCheck(MERGE_SHA, 123, fake.deps);
    expect(result).toEqual({
      ok: false,
      stop: {
        step: 'Supabase check',
        reason: 'Supabase Preview has not reported on def5678 after 10 minutes.',
        next: 'Check the GitHub integration (docs/DATABASE_MIGRATIONS.md), then yarn ship 123 again.',
      },
    });
    expect(fake.deps.clock.now()).toBe(SUPABASE_WAIT_LIMIT_MS);
  });

  it('stops after the limit when the check never completes, naming its status', async () => {
    const fake = createFakeShipDeps(worldWith({ status: 'in_progress', conclusion: '' }));
    const result = await waitForSupabaseCheck(MERGE_SHA, 123, fake.deps);
    expect(result.ok === false && result.stop.reason).toBe(
      'Supabase Preview on def5678 was still in_progress after 10 minutes.'
    );
  });
});
