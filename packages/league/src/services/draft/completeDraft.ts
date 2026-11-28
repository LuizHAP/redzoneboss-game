import { careerPlayers } from '@endzone/database/schema/careerPlayers';
import { draftPicks } from '@endzone/database/schema/draftPicks';
import { draftProspects } from '@endzone/database/schema/draftProspects';
import { drafts, type Draft } from '@endzone/database/schema/drafts';
import { players } from '@endzone/database/schema/players';
import type { Database } from '@endzone/database/types';
import { and, count, eq } from 'drizzle-orm';

import { fillMinimumActive } from './fillMinimumActive';
import { fillRequiredPositions } from './fillRequiredPositions';
import { inBatches } from './insertInBatches';
import { trimTeams } from './trimTeams';
import { DrizzleLeagueRulesRepository } from '../../repositories/leagueRules/drizzleLeagueRulesRepository';
import { runAiMarket } from '../market/runAiMarket';

export async function completeDraft(
  tx: Database,
  draft: Draft,
  coachTeamId: string
): Promise<{ coachRookies: number }> {
  const rules = await new DrizzleLeagueRulesRepository(tx).getRules();
  const undrafted = await tx
    .select()
    .from(draftProspects)
    .where(and(eq(draftProspects.draftId, draft.id), eq(draftProspects.drafted, false)));
  await inBatches(undrafted, (batch) =>
    tx.insert(players).values(
      batch.map((p) => ({
        id: p.id,
        firstName: p.firstName,
        lastName: p.lastName,
        position: p.position,
        teamId: null,
        number: 0,
        age: p.age,
        height: p.height,
        weight: p.weight,
        college: p.college,
        overallRating: p.overallRating,
        salary: rules.veteranMinimumSalary,
        contractYears: 0,
        status: 'active' as const,
        careerId: draft.careerId,
      }))
    )
  );
  await inBatches(undrafted, (batch) =>
    tx.insert(careerPlayers).values(
      batch.map((p) => ({
        careerId: draft.careerId,
        playerId: p.id,
        teamId: null,
        status: 'free_agent' as const,
        salary: rules.veteranMinimumSalary,
        contractYears: 0,
        age: p.age,
        experience: 0,
        overallRating: p.overallRating,
      }))
    )
  );
  await runAiMarket(tx, draft.careerId, coachTeamId, `draft:${draft.id}`, {
    seasonId: draft.seasonId,
    week: 0,
  });
  await trimTeams(tx, draft.careerId, rules, { except: coachTeamId });
  await fillRequiredPositions(tx, draft.careerId, rules, coachTeamId);
  await fillMinimumActive(tx, draft.careerId, rules, coachTeamId);
  await tx
    .update(drafts)
    .set({ status: 'complete', currentPick: draft.totalPicks + 1 })
    .where(eq(drafts.id, draft.id));
  const [row] = await tx
    .select({ n: count() })
    .from(draftPicks)
    .where(
      and(
        eq(draftPicks.draftId, draft.id),
        eq(draftPicks.teamId, coachTeamId),
        eq(draftPicks.outcome, 'drafted')
      )
    );
  return { coachRookies: row?.n ?? 0 };
}
