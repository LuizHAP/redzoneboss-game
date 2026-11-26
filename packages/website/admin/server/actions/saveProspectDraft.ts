'use server';

import { z } from 'zod';

import { adminAction } from './adminAction';
import { AdminRefusal } from './adminRefusal';
import type { AdminActionResult } from './types';

import { saveProspectDraft as saveProspectDraftChange } from '@admin/server/prospects/queueChanges';
import { getDatabase } from '@game/server/db/database';

const saveProspectDraftInput = z.object({ id: z.uuid(), dm: z.string().max(4000) });

const run = adminAction(saveProspectDraftInput, async (_admin, input) => {
  const outcome = await saveProspectDraftChange(getDatabase(), { id: input.id, dm: input.dm });
  if (!outcome.ok) throw new AdminRefusal('not_allowed', 'Prospecto não encontrado.');
  return null;
});

export async function saveProspectDraft(
  input: z.input<typeof saveProspectDraftInput>
): Promise<AdminActionResult<null>> {
  return run(input);
}
