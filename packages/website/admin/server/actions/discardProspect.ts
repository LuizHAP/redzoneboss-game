'use server';

import { z } from 'zod';

import { adminAction } from './adminAction';
import { AdminRefusal } from './adminRefusal';
import type { AdminActionResult } from './types';

import { discardProspect as discardProspectChange } from '@admin/server/prospects/queueChanges';
import { getDatabase } from '@game/server/db/database';

const discardProspectInput = z.object({
  id: z.uuid(),
  reason: z.string().trim().min(1, 'Diga o motivo.').max(400),
});

const run = adminAction(discardProspectInput, async (admin, input) => {
  const outcome = await discardProspectChange(getDatabase(), {
    id: input.id,
    reason: input.reason,
    adminId: admin.userId,
  });
  if (!outcome.ok) throw new AdminRefusal('not_allowed', 'Não deu para descartar este prospecto.');
  return null;
});

export async function discardProspect(
  input: z.input<typeof discardProspectInput>
): Promise<AdminActionResult<null>> {
  return run(input);
}
