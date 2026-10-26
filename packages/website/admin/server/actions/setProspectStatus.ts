'use server';

import { z } from 'zod';

import { adminAction } from './adminAction';
import { AdminRefusal } from './adminRefusal';
import type { AdminActionResult } from './types';

import { PROSPECT_STATUSES } from '@admin/lib/prospects/prospectValues';
import { changeProspectStatus } from '@admin/server/prospects/changeProspectStatus';
import { getDatabase } from '@game/server/db/database';

const setProspectStatusInput = z.object({ id: z.uuid(), status: z.enum(PROSPECT_STATUSES) });

const run = adminAction(setProspectStatusInput, async (admin, { id, status }) => {
  const outcome = await changeProspectStatus(getDatabase(), {
    prospect: { id },
    status,
    note: null,
    author: { source: 'admin', userId: admin.userId },
  });
  if (!outcome.ok) throw new AdminRefusal('not_allowed', 'Prospecto não encontrado.');
  return { status: outcome.status, statusAt: outcome.statusAt };
});

export async function setProspectStatus(
  input: z.input<typeof setProspectStatusInput>
): Promise<AdminActionResult<{ status: string; statusAt: string }>> {
  return run(input);
}
