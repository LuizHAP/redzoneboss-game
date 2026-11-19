import { careerPlayers } from '@endzone/database/schema/careerPlayers';
import { draftProspects } from '@endzone/database/schema/draftProspects';
import { drafts } from '@endzone/database/schema/drafts';
import { players } from '@endzone/database/schema/players';
import type { Database } from '@endzone/database/types';
import { and, eq, inArray, sql } from 'drizzle-orm';

import { inBatches } from './insertInBatches';

export interface MadePick {
  overall: number;
  teamId: string;
  outcome: 'drafted' | 'passed';
  madeBy: 'coach' | 'auto' | 'ai' | null;
  passReason: 'no_cap_space' | 'coach' | null;
  prospect: typeof draftProspects.$inferSelect | null;
  salary: number;
  years: number;
  number: number;
}

export async function writeDraftPicks(
  tx: Database,
  draftId: string,
  careerId: string,
  made: MadePick[],
  nextPick: number
): Promise<void> {
  const drafted = made.filter((pick) => pick.prospect !== null);
  await inBatches(drafted, (batch) =>
    tx.insert(players).values(
      batch.map((pick) => ({
        id: pick.prospect!.id,
        firstName: pick.prospect!.firstName,
        lastName: pick.prospect!.lastName,
        position: pick.prospect!.position,
        teamId: null,
        number: pick.number,
        age: pick.prospect!.age,
        height: pick.prospect!.height,
        weight: pick.prospect!.weight,
        college: pick.prospect!.college,
        overallRating: pick.prospect!.overallRating,
        salary: pick.salary,
        contractYears: pick.years,
        status: 'active' as const,
        careerId,
      }))
    )
  );
  await inBatches(drafted, (batch) =>
    tx.insert(careerPlayers).values(
      batch.map((pick) => ({
        careerId,
        playerId: pick.prospect!.id,
        teamId: pick.teamId,
        status: 'active' as const,
        salary: pick.salary,
        contractYears: pick.years,
        age: pick.prospect!.age,
        experience: 0,
        overallRating: pick.prospect!.overallRating,
      }))
    )
  );
  await inBatches(made, async (batch) => {
    const rows = sql.join(
      batch.map(
        (pick) =>
          sql`(${pick.overall}::integer, ${pick.outcome}::text, ${pick.prospect?.id ?? null}::text, ${pick.madeBy}::text, ${pick.passReason}::text)`
      ),
      sql`, `
    );
    await tx.execute(sql`
      update draft_picks
      set outcome = v.outcome, prospect_id = v.prospect_id, made_by = v.made_by, pass_reason = v.pass_reason
      from (values ${rows}) as v (overall, outcome, prospect_id, made_by, pass_reason)
      where draft_picks.draft_id = ${draftId} and draft_picks.overall = v.overall
    `);
  });
  await inBatches(drafted, (batch) =>
    tx
      .update(draftProspects)
      .set({ drafted: true })
      .where(
        and(
          eq(draftProspects.draftId, draftId),
          inArray(
            draftProspects.id,
            batch.map((pick) => pick.prospect!.id)
          )
        )
      )
  );
  await tx.update(drafts).set({ currentPick: nextPick }).where(eq(drafts.id, draftId));
}
