import { draftPicks } from '@endzone/database/schema/draftPicks';
import { draftProspects } from '@endzone/database/schema/draftProspects';
import { drafts } from '@endzone/database/schema/drafts';
import type { Database } from '@endzone/database/types';
import { createRandomGenerator } from '@endzone/engine/randomGenerator';
import { and, eq } from 'drizzle-orm';
import { v4 as uuidv4 } from 'uuid';

import { classContext } from './classContext';
import { inBatches } from './insertInBatches';
import { playerCeiling } from './playerCeiling';
import { readDraftOrderInputs } from './readDraftOrderInputs';
import { generateDraftClass } from '../../domains/draft/draftClass/generateDraftClass';
import { buildDraftOrder } from '../../domains/draft/draftOrder/buildDraftOrder';
import { offseasonSeed } from '../../domains/offseason/offseasonSeed';

interface DraftYear {
  careerId: string;
  completedSeasonId: string;
  seasonId: string;
  year: number;
}

export async function createDraft(tx: Database, input: DraftYear): Promise<string> {
  const [existing] = await tx
    .select({ id: drafts.id })
    .from(drafts)
    .where(and(eq(drafts.careerId, input.careerId), eq(drafts.seasonId, input.seasonId)));
  if (existing) return existing.id;

  const order = buildDraftOrder(
    await readDraftOrderInputs(tx, input.completedSeasonId),
    createRandomGenerator(offseasonSeed(`draft-order:${input.careerId}:${input.year}`))
  );
  const context = await classContext(tx, input.careerId);
  const prospects = generateDraftClass(
    {
      ...context,
      ceilingOf: (prospect) => playerCeiling({ ...prospect, experience: 0 }),
    },
    createRandomGenerator(offseasonSeed(`draft-class:${input.careerId}:${input.year}`))
  );

  const draftId = uuidv4();
  await tx.insert(drafts).values({
    id: draftId,
    careerId: input.careerId,
    seasonId: input.seasonId,
    totalPicks: order.length,
  });
  await inBatches(order, (batch) =>
    tx.insert(draftPicks).values(batch.map((slot) => ({ draftId, ...slot })))
  );
  await inBatches(prospects, (batch) =>
    tx.insert(draftProspects).values(
      batch.map((prospect) => ({
        ...prospect,
        draftId,
        id: uuidv4(),
        position: prospect.position as (typeof draftProspects.$inferInsert)['position'],
      }))
    )
  );
  return draftId;
}
