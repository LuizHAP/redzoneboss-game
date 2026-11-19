import { careers } from '@endzone/database/schema/careers';
import { draftPicks, type DraftPick } from '@endzone/database/schema/draftPicks';
import { draftProspects, type DraftProspect } from '@endzone/database/schema/draftProspects';
import type { Draft } from '@endzone/database/schema/drafts';
import type { Database } from '@endzone/database/types';
import { and, asc, eq, gte, ne } from 'drizzle-orm';

import type { NeedPlayer } from '../../domains/draft/teamNeeds/teamNeeds';
import { DrizzleLeagueRulesRepository } from '../../repositories/leagueRules/drizzleLeagueRulesRepository';
import { rosterOf } from '../../repositories/roster/rosterOf';

export interface DraftContext {
  coachTeamId: string;
  pending: DraftPick[];
  board: DraftProspect[];
  space: Map<string, number>;
  players: Map<string, NeedPlayer[]>;
  numbers: Map<string, Set<number>>;
}

export async function loadDraftContext(tx: Database, draft: Draft): Promise<DraftContext> {
  const roster = rosterOf(tx, { careerId: draft.careerId });
  const [[career], rules, pending, board, rows] = await Promise.all([
    tx.select({ teamId: careers.teamId }).from(careers).where(eq(careers.id, draft.careerId)),
    new DrizzleLeagueRulesRepository(tx).getRules(),
    tx
      .select()
      .from(draftPicks)
      .where(
        and(
          eq(draftPicks.draftId, draft.id),
          eq(draftPicks.outcome, 'pending'),
          gte(draftPicks.overall, draft.currentPick)
        )
      )
      .orderBy(asc(draftPicks.overall)),
    tx
      .select()
      .from(draftProspects)
      .where(and(eq(draftProspects.draftId, draft.id), eq(draftProspects.drafted, false)))
      .orderBy(asc(draftProspects.rank)),
    tx
      .select({
        teamId: roster.teamId,
        position: roster.position,
        overall: roster.overallRating,
        age: roster.age,
        salary: roster.salary,
        status: roster.status,
        number: roster.number,
      })
      .from(roster)
      .where(ne(roster.status, 'retired')),
  ]);
  const space = new Map<string, number>();
  const players = new Map<string, NeedPlayer[]>();
  const numbers = new Map<string, Set<number>>();
  for (const row of rows) {
    if (row.teamId === null) continue;
    space.set(row.teamId, (space.get(row.teamId) ?? rules.salaryCap) - row.salary);
    numbers.set(row.teamId, (numbers.get(row.teamId) ?? new Set<number>()).add(row.number));
    if (row.status !== 'active') continue;
    const list = players.get(row.teamId) ?? [];
    list.push({ position: row.position, overall: row.overall, age: row.age });
    players.set(row.teamId, list);
  }
  for (const slot of pending) {
    if (!space.has(slot.teamId)) space.set(slot.teamId, rules.salaryCap);
  }
  return { coachTeamId: career!.teamId, pending, board, space, players, numbers };
}
