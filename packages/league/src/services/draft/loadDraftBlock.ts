import { draftPicks } from '@endzone/database/schema/draftPicks';
import { draftProspects } from '@endzone/database/schema/draftProspects';
import { drafts } from '@endzone/database/schema/drafts';
import { seasons } from '@endzone/database/schema/seasons';
import type { Database } from '@endzone/database/types';
import type { DraftBlockData, DraftSlotLabel, DraftState } from '@endzone/shared/types/draft';
import { and, asc, eq } from 'drizzle-orm';

import { toDraftedProspect } from './draftViews';
import type { DraftScope } from './lockDraft';
import { isOverLimits, rosterCounts } from './rosterWarning';
import { slotContract } from '../../domains/draft/slotScale/slotContract';
import { DrizzleLeagueRulesRepository } from '../../repositories/leagueRules/drizzleLeagueRulesRepository';
import { readTeamPlayers } from '../../repositories/market/marketRows';

const label = (slot: { overall: number; round: number; pickInRound: number }): DraftSlotLabel => ({
  overall: slot.overall,
  round: slot.round,
  pickInRound: slot.pickInRound,
});

export async function loadDraftBlock(
  db: Database,
  scope: DraftScope
): Promise<DraftBlockData | null> {
  const [draft] = await db
    .select()
    .from(drafts)
    .where(and(eq(drafts.careerId, scope.careerId), eq(drafts.seasonId, scope.seasonId)));
  if (!draft) return null;
  const [season] = await db.select().from(seasons).where(eq(seasons.id, scope.seasonId));
  if ((season?.currentWeek ?? 1) > 1) return null;

  const slots = await db
    .select()
    .from(draftPicks)
    .where(eq(draftPicks.draftId, draft.id))
    .orderBy(asc(draftPicks.overall));
  const mine = slots.filter((slot) => slot.teamId === scope.teamId);
  const current = slots.find((slot) => slot.overall === draft.currentPick);
  const pending = mine.filter((slot) => slot.outcome === 'pending');
  const drafted = mine.filter((slot) => slot.outcome === 'drafted' && slot.prospectId !== null);
  const [best] = drafted;
  const [row] =
    best === undefined
      ? []
      : await db
          .select()
          .from(draftProspects)
          .where(
            and(eq(draftProspects.draftId, draft.id), eq(draftProspects.id, best.prospectId!))
          );
  const [classSize] = await db
    .select({ id: draftProspects.id })
    .from(draftProspects)
    .where(eq(draftProspects.draftId, draft.id))
    .then((rows) => [rows.length]);

  const complete = draft.status === 'complete';
  const state: DraftState = complete
    ? 'complete'
    : current?.teamId === scope.teamId
      ? 'on_clock'
      : 'waiting';
  let rosterOver: DraftBlockData['rosterOver'] = null;
  if (complete && draft.trimmedAt === null) {
    const rules = await new DrizzleLeagueRulesRepository(db).getRules();
    const counts = rosterCounts(await readTeamPlayers(db, scope.careerId, scope.teamId));
    if (isOverLimits(counts, rules)) {
      rosterOver = { active: counts.active, limit: rules.activeRosterLimit };
    }
  }
  return {
    state,
    currentOverall: complete ? null : draft.currentPick,
    currentSlot: complete || current === undefined ? null : label(current),
    nextCoachSlot: pending[0] === undefined ? null : label(pending[0]),
    totalPicks: draft.totalPicks,
    classSize: classSize ?? 0,
    coachPickCount: mine.length,
    coachPicksLeft: pending.length,
    rookiesSigned: drafted.length,
    rookiePayroll: drafted.reduce((sum, slot) => sum + slotContract(slot.overall).salary, 0),
    topPick:
      row === undefined || best === undefined
        ? null
        : { ...toDraftedProspect(row, best.overall), slot: label(best) },
    rosterOver,
  };
}
