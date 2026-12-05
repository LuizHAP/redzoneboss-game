import { featureFlags } from '@endzone/database/schema/featureFlags';
import { describe, expect, it } from 'vitest';

import { listFeatureFlags } from './listFeatureFlags';

import { openServerTestDatabase } from '@game/server/testing/serverTestDatabase';

describe('the feature flags list', () => {
  it('lists each flag with its state and the time of its last change as an ISO date', async () => {
    const db = await openServerTestDatabase({ seed: false });
    await db
      .insert(featureFlags)
      .values({ key: 'beta', enabled: true, updatedAt: '2026-10-24 17:02:11.5+00' });

    const flags = await listFeatureFlags(db);

    expect(flags.map(({ key, enabled }) => ({ key, enabled }))).toEqual([
      { key: 'auth_apple', enabled: false },
      { key: 'auth_discord', enabled: false },
      { key: 'auth_google', enabled: false },
      { key: 'beta', enabled: true },
      { key: 'demo', enabled: false },
      { key: 'game', enabled: false },
    ]);
    expect(flags[3]!.updatedAt).toBe('2026-10-24T17:02:11Z');
  });
});
