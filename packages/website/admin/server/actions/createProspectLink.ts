'use server';

import { z } from 'zod';

import { adminAction } from './adminAction';
import { AdminRefusal } from './adminRefusal';
import type { AdminActionResult } from './types';

import { assignProspectRef } from '@admin/server/prospects/assignProspectRef';
import { getDatabase } from '@game/server/db/database';

const createProspectLinkInput = z.object({ id: z.uuid() });

const run = adminAction(createProspectLinkInput, async (_admin, input) => {
  const outcome = await assignProspectRef(getDatabase(), { id: input.id });
  if (outcome.ok) return { ref: outcome.ref };
  throw new AdminRefusal(
    'not_allowed',
    outcome.error === 'not_found'
      ? 'Prospecto não encontrado.'
      : 'Só um prospecto aprovado, fora do X, recebe link.'
  );
});

export async function createProspectLink(
  input: z.input<typeof createProspectLinkInput>
): Promise<AdminActionResult<{ ref: string }>> {
  return run(input);
}
