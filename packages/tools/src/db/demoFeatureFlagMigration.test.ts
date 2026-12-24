import { featureFlags } from '@endzone/database/schema/schema';
import { describe, expect, it } from 'vitest';

import { initTestDatabase } from '@/tests/testDatabase';

describe('demo feature flag migration', () => {
  it('adds the demo flag switched off and leaves the game flag as it was', async () => {
    const db = await initTestDatabase({ seed: false });

    const rows = await db
      .select({ key: featureFlags.key, enabled: featureFlags.enabled })
      .from(featureFlags);

    expect(rows).toEqual(
      expect.arrayContaining([
        { key: 'demo', enabled: false },
        { key: 'game', enabled: false },
      ])
    );
  });
});
