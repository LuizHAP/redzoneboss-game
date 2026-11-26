import { careerTradePlayers, careerTrades } from '@endzone/database/schema/careerTrades';
import { draftPicks } from '@endzone/database/schema/draftPicks';
import { draftProspects } from '@endzone/database/schema/draftProspects';
import { drafts } from '@endzone/database/schema/drafts';
import { offseasonPlayerChanges } from '@endzone/database/schema/offseasonPlayerChanges';
import type { Database } from '@endzone/database/types';
import { inArray } from 'drizzle-orm';

import type { CareerScope } from './types';

export async function deleteTradeAndDraftRows(tx: Database, scope: CareerScope): Promise<void> {
  const { careerIds, seasonIds } = scope;
  const trades = tx
    .select({ id: careerTrades.id })
    .from(careerTrades)
    .where(inArray(careerTrades.careerId, careerIds));
  const careerDrafts = tx
    .select({ id: drafts.id })
    .from(drafts)
    .where(inArray(drafts.careerId, careerIds));
  await tx.delete(careerTradePlayers).where(inArray(careerTradePlayers.tradeId, trades));
  await tx.delete(careerTrades).where(inArray(careerTrades.careerId, careerIds));
  await tx.delete(draftPicks).where(inArray(draftPicks.draftId, careerDrafts));
  await tx.delete(draftProspects).where(inArray(draftProspects.draftId, careerDrafts));
  await tx.delete(drafts).where(inArray(drafts.careerId, careerIds));
  await tx
    .delete(offseasonPlayerChanges)
    .where(inArray(offseasonPlayerChanges.seasonId, seasonIds));
}
