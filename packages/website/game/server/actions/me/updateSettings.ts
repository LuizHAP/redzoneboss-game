'use server';

import { randomUUID } from 'node:crypto';

import { userSettings } from '@endzone/database/schema/users';
import { userSettingsSchema } from '@endzone/shared/schemas';
import type { z } from 'zod';

import { playerAction } from '../playerAction';
import type { ActionResult } from '../types';

import { captureServerEvent } from '@game/server/analytics/captureServerEvent';
import { profileSettingsColumns } from '@game/server/data/me/profileColumns';
import type { ProfileSettings } from '@game/server/data/me/types';
import { getDatabase } from '@game/server/db/database';

const updateSettingsInput = userSettingsSchema
  .pick({
    theme: true,
    soundEnabled: true,
    notificationsEnabled: true,
    autoSaveEnabled: true,
    difficultyLevel: true,
    gameSpeed: true,
  })
  .partial();

const run = playerAction(
  updateSettingsInput,
  async (player, input) => {
    const changes = Object.fromEntries(
      Object.entries(input).filter(([, value]) => value !== undefined)
    ) as Partial<ProfileSettings>;
    const now = new Date().toISOString();
    const [saved] = await getDatabase()
      .insert(userSettings)
      .values({ id: `settings-${randomUUID()}`, userId: player.userId, ...changes, updatedAt: now })
      .onConflictDoUpdate({ target: userSettings.userId, set: { ...changes, updatedAt: now } })
      .returning(profileSettingsColumns);
    if (saved === undefined) {
      throw new Error(`No settings saved for player ${player.userId}`);
    }
    captureServerEvent(player, 'settings_changed', { settings: Object.keys(changes) });
    return saved;
  },
  { name: 'updateSettings' }
);

export async function updateSettings(
  input: z.input<typeof updateSettingsInput>
): Promise<ActionResult<ProfileSettings>> {
  return run(input);
}
