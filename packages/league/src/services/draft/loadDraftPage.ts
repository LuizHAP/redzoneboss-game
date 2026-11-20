import { draftPicks } from '@endzone/database/schema/draftPicks';
import { draftProspects } from '@endzone/database/schema/draftProspects';
import { drafts } from '@endzone/database/schema/drafts';
import { teams } from '@endzone/database/schema/teams';
import type { Database } from '@endzone/database/types';
import type {
  DraftNeed,
  DraftPageData,
  DraftPickView,
  DraftState,
} from '@endzone/shared/types/draft';
import { and, asc, eq } from 'drizzle-orm';

import { toBoardProspect, toDraftedProspect } from './draftViews';
import type { DraftScope } from './lockDraft';
import { isOverLimits, rosterCounts } from './rosterWarning';
import { slotContract } from '../../domains/draft/slotScale/slotContract';
import { teamNeedDetails } from '../../domains/draft/teamNeeds/teamNeeds';
import { rosterNeeds } from '../../domains/market/rosterNeeds/rosterNeeds';
import { DrizzleLeagueRulesRepository } from '../../repositories/leagueRules/drizzleLeagueRulesRepository';
import { readTeamPlayers } from '../../repositories/market/marketRows';

const FEED_SIZE = 12;
const NEEDS_SHOWN = 5;

export async function loadDraftPage(
  db: Database,
  scope: DraftScope
): Promise<DraftPageData | null> {
  const [draft] = await db
    .select()
    .from(drafts)
    .where(and(eq(drafts.careerId, scope.careerId), eq(drafts.seasonId, scope.seasonId)));
  if (!draft) return null;
  const [slots, prospects, teamRows, roster, rules] = await Promise.all([
    db
      .select()
      .from(draftPicks)
      .where(eq(draftPicks.draftId, draft.id))
      .orderBy(asc(draftPicks.overall)),
    db
      .select()
      .from(draftProspects)
      .where(eq(draftProspects.draftId, draft.id))
      .orderBy(asc(draftProspects.rank)),
    db
      .select({
        id: teams.id,
        city: teams.city,
        name: teams.name,
        abbreviation: teams.abbreviation,
        primaryColor: teams.primaryColor,
        secondaryColor: teams.secondaryColor,
        logoUrl: teams.logoUrl,
      })
      .from(teams),
    readTeamPlayers(db, scope.careerId, scope.teamId),
    new DrizzleLeagueRulesRepository(db).getRules(),
  ]);
  const team = new Map(teamRows.map((row) => [row.id, row]));
  const byId = new Map(prospects.map((row) => [row.id, row]));
  const view = (slot: (typeof slots)[number]): DraftPickView => {
    const row = slot.prospectId === null ? undefined : byId.get(slot.prospectId);
    return {
      overall: slot.overall,
      round: slot.round,
      pickInRound: slot.pickInRound,
      team: team.get(slot.teamId)!,
      outcome: slot.outcome,
      madeBy: slot.madeBy,
      prospect: row === undefined ? null : toDraftedProspect(row, slot.overall),
      isCoach: slot.teamId === scope.teamId,
    };
  };
  const views = slots.map(view);
  const current = draft.status === 'complete' ? null : (views[draft.currentPick - 1] ?? null);
  const state: DraftState =
    draft.status === 'complete' ? 'complete' : current?.isCoach === true ? 'on_clock' : 'waiting';
  const coachPicks = views.filter((pick) => pick.isCoach);
  const active = roster.filter((p) => p.status === 'active');
  const lacking = rosterNeeds(active);
  const weekOne = new Set(lacking.filter((n) => n.kind === 'week1').map((n) => n.position));
  const needs: DraftNeed[] = [...teamNeedDetails(active).entries()]
    .sort(
      ([pa, a], [pb, b]) => Number(weekOne.has(pb)) - Number(weekOne.has(pa)) || b.score - a.score
    )
    .slice(0, NEEDS_SHOWN)
    .map(([position, { missingStarters, missingBackups, oldStarters }]) => ({
      position,
      missingStarters,
      missingBackups,
      oldStarters,
    }));
  const counts = rosterCounts(roster);
  const over = isOverLimits(counts, rules);
  return {
    draftId: draft.id,
    totalPicks: draft.totalPicks,
    picksMade: views.filter((pick) => pick.outcome !== 'pending').length,
    classSize: prospects.length,
    state,
    currentPick: current,
    currentSalary: current === null ? null : slotContract(current.overall).salary,
    coachPicksLeft: coachPicks.filter((pick) => pick.outcome === 'pending').length,
    board: prospects.filter((row) => !row.drafted).map(toBoardProspect),
    feed: views
      .filter((pick) => pick.outcome !== 'pending')
      .slice(-FEED_SIZE)
      .reverse(),
    coachPicks,
    needs,
    rosterNeeds: lacking,
    rosterWarning: over && draft.trimmedAt === null ? counts : null,
    rookiePayroll: coachPicks.reduce((sum, pick) => sum + (pick.prospect?.salary ?? 0), 0),
  };
}
