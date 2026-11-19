import { careers } from '@endzone/database/schema/careers';
import { drafts } from '@endzone/database/schema/drafts';
import type { Database } from '@endzone/database/types';
import { and, eq, isNull } from 'drizzle-orm';

import { trimTeams } from './trimTeams';
import { ConflictError } from '../../errors/apiError';
import { DrizzleLeagueRulesRepository } from '../../repositories/leagueRules/drizzleLeagueRulesRepository';

export const DRAFT_OPEN_MESSAGE = 'The draft is not complete: finish it before week 1';

export async function readyForWeekOne(tx: Database, seasonId: string): Promise<void> {
  const [draft] = await tx.select().from(drafts).where(eq(drafts.seasonId, seasonId));
  if (!draft) return;
  if (draft.status === 'open') throw ConflictError(DRAFT_OPEN_MESSAGE);
  if (draft.trimmedAt !== null) return;
  const [claimed] = await tx
    .update(drafts)
    .set({ trimmedAt: new Date().toISOString() })
    .where(and(eq(drafts.id, draft.id), isNull(drafts.trimmedAt)))
    .returning({ id: drafts.id });
  if (!claimed) return;
  const [career] = await tx
    .select({ teamId: careers.teamId })
    .from(careers)
    .where(eq(careers.id, draft.careerId));
  const rules = await new DrizzleLeagueRulesRepository(tx).getRules();
  await trimTeams(tx, draft.careerId, rules, { only: career!.teamId });
}
