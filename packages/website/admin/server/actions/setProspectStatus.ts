'use server';

import { partnerProspects } from '@endzone/database/schema/partnerProspects';
import { partnerProspectStatusChanges } from '@endzone/database/schema/partnerProspectStatusChanges';
import { and, eq, ne, sql } from 'drizzle-orm';
import { z } from 'zod';

import { adminAction } from './adminAction';
import { AdminRefusal } from './adminRefusal';
import type { AdminActionResult } from './types';

import { PROSPECT_STATUSES } from '@admin/lib/prospects/prospectValues';
import { getDatabase } from '@game/server/db/database';

const setProspectStatusInput = z.object({ id: z.uuid(), status: z.enum(PROSPECT_STATUSES) });

const run = adminAction(setProspectStatusInput, async (admin, { id, status }) =>
  getDatabase().transaction(async (tx) => {
    const [changed] = await tx
      .update(partnerProspects)
      .set({ status, statusAt: sql`now()` })
      .where(and(eq(partnerProspects.id, id), ne(partnerProspects.status, status)))
      .returning({ statusAt: partnerProspects.statusAt });
    if (changed === undefined) {
      const [current] = await tx
        .select({ statusAt: partnerProspects.statusAt })
        .from(partnerProspects)
        .where(eq(partnerProspects.id, id));
      if (current === undefined) throw new AdminRefusal('not_allowed', 'Prospecto não encontrado.');
      return { status, statusAt: current.statusAt.toISOString() };
    }
    await tx
      .insert(partnerProspectStatusChanges)
      .values({ prospectId: id, status, changedBy: admin.userId });
    return { status, statusAt: changed.statusAt.toISOString() };
  })
);

export async function setProspectStatus(
  input: z.input<typeof setProspectStatusInput>
): Promise<AdminActionResult<{ status: string; statusAt: string }>> {
  return run(input);
}
