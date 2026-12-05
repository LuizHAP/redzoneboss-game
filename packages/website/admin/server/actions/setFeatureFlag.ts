'use server';

import { featureFlags } from '@endzone/database/schema/featureFlags';
import { eq, sql } from 'drizzle-orm';
import { z } from 'zod';

import { adminAction } from './adminAction';
import { AdminRefusal } from './adminRefusal';
import type { AdminActionResult } from './types';

import { getDatabase } from '@game/server/db/database';

import { forgetDemoAvailability } from '@/lib/demoAvailability';
import { forgetGameAvailability } from '@/lib/gameAvailability';

const setFeatureFlagInput = z.object({ key: z.string(), enabled: z.boolean() });

const run = adminAction(setFeatureFlagInput, async (_admin, { key, enabled }) => {
  const [flag] = await getDatabase()
    .update(featureFlags)
    .set({ enabled, updatedAt: sql`now()::text` })
    .where(eq(featureFlags.key, key))
    .returning({ key: featureFlags.key });
  if (flag === undefined) {
    throw new AdminRefusal('not_allowed', 'Esta flag não existe.');
  }
  // Other servers keep their answer until their own 15 s cache runs out.
  forgetGameAvailability();
  forgetDemoAvailability();
  return { key, enabled };
});

export async function setFeatureFlag(
  input: z.input<typeof setFeatureFlagInput>
): Promise<AdminActionResult<{ key: string; enabled: boolean }>> {
  return run(input);
}
