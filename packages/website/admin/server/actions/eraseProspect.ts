'use server';

import { z } from 'zod';

import { adminAction } from './adminAction';
import { AdminRefusal } from './adminRefusal';
import type { AdminActionResult } from './types';

import { eraseProspect as eraseProspectChange } from '@admin/server/prospects/queueChanges';
import { getDatabase } from '@game/server/db/database';

const eraseProspectInput = z.object({ id: z.uuid() });

const run = adminAction(eraseProspectInput, async (admin, input) => {
  const outcome = await eraseProspectChange(getDatabase(), { id: input.id, adminId: admin.userId });
  if (!outcome.ok) throw new AdminRefusal('not_allowed', 'Prospecto não encontrado.');
  return null;
});

export async function eraseProspect(
  input: z.input<typeof eraseProspectInput>
): Promise<AdminActionResult<null>> {
  return run(input);
}
