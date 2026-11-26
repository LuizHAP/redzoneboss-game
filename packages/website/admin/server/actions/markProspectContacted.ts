'use server';

import { z } from 'zod';

import { adminAction } from './adminAction';
import { AdminRefusal } from './adminRefusal';
import type { AdminActionResult } from './types';

import { markProspectContacted as markProspectContactedChange } from '@admin/server/prospects/queueChanges';
import { getDatabase } from '@game/server/db/database';

const markProspectContactedInput = z.object({ id: z.uuid() });

const run = adminAction(markProspectContactedInput, async (admin, input) => {
  const outcome = await markProspectContactedChange(getDatabase(), {
    id: input.id,
    adminId: admin.userId,
  });
  if (!outcome.ok)
    throw new AdminRefusal('not_allowed', 'Aprove o prospecto antes de marcar como contatado.');
  return null;
});

export async function markProspectContacted(
  input: z.input<typeof markProspectContactedInput>
): Promise<AdminActionResult<null>> {
  return run(input);
}
