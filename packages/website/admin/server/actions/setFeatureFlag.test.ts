import { featureFlags } from '@endzone/database/schema/featureFlags';
import type { Database } from '@endzone/database/types';
import { eq } from 'drizzle-orm';
import { beforeEach, describe, expect, it } from 'vitest';

import { setFeatureFlag } from './setFeatureFlag';

import { adminForTest } from '@admin/server/testing/adminForTest';
import { openServerTestDatabase } from '@game/server/testing/serverTestDatabase';
import { signUpForTest } from '@game/server/testing/signUpForTest';
import { signInForTest } from '@game/server/testing/testSession';

import { forgetDemoAvailability } from '@/lib/demoAvailability';
import { forgetGameAvailability } from '@/lib/gameAvailability';

const ADMIN = '7a1c2b3a-0000-4000-8000-00000000af01';
const PLAYER = '7a1c2b3a-0000-4000-8000-00000000af02';

describe('switching a feature flag', () => {
  let db: Database;

  async function gameFlag() {
    const [row] = await db.select().from(featureFlags).where(eq(featureFlags.key, 'game'));
    return row!;
  }

  beforeEach(async () => {
    db = await openServerTestDatabase({ seed: false });
    await adminForTest(db, ADMIN);
    await signUpForTest(db, PLAYER);
    await db
      .update(featureFlags)
      .set({ enabled: false, updatedAt: '2026-01-01 00:00:00+00' })
      .where(eq(featureFlags.key, 'game'));
  });

  it('lets an admin turn the game on and off, stamping the change and dropping the cached answer', async () => {
    signInForTest(ADMIN);

    expect(await setFeatureFlag({ key: 'game', enabled: true })).toEqual({
      ok: true,
      data: { key: 'game', enabled: true },
    });
    const opened = await gameFlag();
    expect(opened.enabled).toBe(true);
    expect(opened.updatedAt).not.toBe('2026-01-01 00:00:00+00');
    expect(forgetGameAvailability).toHaveBeenCalledOnce();

    await setFeatureFlag({ key: 'game', enabled: false });
    expect((await gameFlag()).enabled).toBe(false);
  });

  it('switches the demo flag, dropping the cached demo answer and leaving the game flag as it is', async () => {
    signInForTest(ADMIN);

    expect(await setFeatureFlag({ key: 'demo', enabled: true })).toEqual({
      ok: true,
      data: { key: 'demo', enabled: true },
    });

    const [demo] = await db.select().from(featureFlags).where(eq(featureFlags.key, 'demo'));
    expect(demo?.enabled).toBe(true);
    expect((await gameFlag()).enabled).toBe(false);
    expect(forgetDemoAvailability).toHaveBeenCalledOnce();
  });

  it('answers not found to anyone who is not an admin, and changes nothing', async () => {
    signInForTest(PLAYER);

    expect(await setFeatureFlag({ key: 'game', enabled: true })).toEqual({
      ok: false,
      error: 'not_found',
    });
    expect((await gameFlag()).enabled).toBe(false);
    expect(forgetGameAvailability).not.toHaveBeenCalled();
  });

  it('refuses a flag that does not exist', async () => {
    signInForTest(ADMIN);

    expect(await setFeatureFlag({ key: 'nope', enabled: true })).toMatchObject({
      ok: false,
      error: 'not_allowed',
    });
    expect(
      await db
        .select({ key: featureFlags.key })
        .from(featureFlags)
        .where(eq(featureFlags.key, 'nope'))
    ).toEqual([]);
  });
});
