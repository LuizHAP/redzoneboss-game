'use server';

import { userSettings } from '@endzone/database/schema/users';
import { eq } from 'drizzle-orm';
import { z } from 'zod';

import { playerAction } from '../playerAction';
import type { ActionResult } from '../types';

import { getDatabase } from '@game/server/db/database';

const run = playerAction(
  z.undefined(),
  async (player) => {
    await getDatabase()
      .update(userSettings)
      .set({ tutorialProgress: '{}', lastTutorialStep: '', updatedAt: new Date().toISOString() })
      .where(eq(userSettings.userId, player.userId));
    return null;
  },
  { name: 'resetTutorial' }
);

export async function resetTutorial(): Promise<ActionResult<null>> {
  return run(undefined);
}
