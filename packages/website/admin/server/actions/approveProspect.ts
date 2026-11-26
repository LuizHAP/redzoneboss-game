'use server';

import { z } from 'zod';

import { adminAction } from './adminAction';
import { AdminRefusal } from './adminRefusal';
import type { AdminActionResult } from './types';

import { approveProspect as approveProspectChange } from '@admin/server/prospects/queueChanges';
import { getDatabase } from '@game/server/db/database';

const approveProspectInput = z.object({ id: z.uuid() });

const run = adminAction(approveProspectInput, async (admin, input) => {
  const outcome = await approveProspectChange(getDatabase(), {
    id: input.id,
    adminId: admin.userId,
  });
  if (!outcome.ok)
    throw new AdminRefusal('not_allowed', 'Só um prospecto novo ou qualificado pode ser aprovado.');
  return null;
});

export async function approveProspect(
  input: z.input<typeof approveProspectInput>
): Promise<AdminActionResult<null>> {
  return run(input);
}
