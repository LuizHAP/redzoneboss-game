import { leagueWeekCloses, type LeagueWeekClose } from '@endzone/database/schema/leagues';
import type { Database } from '@endzone/database/types';
import { and, desc, eq, isNotNull, isNull } from 'drizzle-orm';

export type ClaimResult =
  | { status: 'claimed'; close: LeagueWeekClose }
  | { status: 'already_closed' | 'in_progress' };

export async function claimClose(
  tx: Database,
  input: {
    leagueId: string;
    week: number;
    via: LeagueWeekClose['via'];
    now: Date;
    leaseSeconds: number;
  }
): Promise<ClaimResult> {
  const claimedAt = input.now.toISOString();
  const [inserted] = await tx
    .insert(leagueWeekCloses)
    .values({ leagueId: input.leagueId, week: input.week, via: input.via, claimedAt })
    .onConflictDoNothing()
    .returning();
  if (inserted) return { status: 'claimed', close: inserted };

  const [existing] = await tx
    .select()
    .from(leagueWeekCloses)
    .where(
      and(eq(leagueWeekCloses.leagueId, input.leagueId), eq(leagueWeekCloses.week, input.week))
    );
  if (!existing) return { status: 'in_progress' };
  if (existing.closedAt !== null) return { status: 'already_closed' };

  const leaseEnd = new Date(existing.claimedAt).getTime() + input.leaseSeconds * 1000;
  if (leaseEnd > input.now.getTime()) return { status: 'in_progress' };

  const [reclaimed] = await tx
    .update(leagueWeekCloses)
    .set({ claimedAt, via: input.via })
    .where(
      and(
        eq(leagueWeekCloses.id, existing.id),
        isNull(leagueWeekCloses.closedAt),
        eq(leagueWeekCloses.claimedAt, existing.claimedAt)
      )
    )
    .returning();
  return reclaimed ? { status: 'claimed', close: reclaimed } : { status: 'in_progress' };
}

export async function planClose(
  tx: Database,
  closeId: string,
  plan: { humans: number; humansReady: number; aiTeamIds: string[] }
): Promise<void> {
  await tx
    .update(leagueWeekCloses)
    .set({ humans: plan.humans, humansReady: plan.humansReady, aiTeamIds: plan.aiTeamIds })
    .where(eq(leagueWeekCloses.id, closeId));
}

export async function finishClose(tx: Database, closeId: string, closedAt: Date): Promise<void> {
  await tx
    .update(leagueWeekCloses)
    .set({ closedAt: closedAt.toISOString() })
    .where(eq(leagueWeekCloses.id, closeId));
}

export async function selectLastClose(
  db: Database,
  leagueId: string
): Promise<LeagueWeekClose | null> {
  const [row] = await db
    .select()
    .from(leagueWeekCloses)
    .where(and(eq(leagueWeekCloses.leagueId, leagueId), isNotNull(leagueWeekCloses.closedAt)))
    .orderBy(desc(leagueWeekCloses.week))
    .limit(1);
  return row ?? null;
}

export async function selectUnfinishedClose(
  db: Database,
  leagueId: string
): Promise<LeagueWeekClose | null> {
  const [row] = await db
    .select()
    .from(leagueWeekCloses)
    .where(and(eq(leagueWeekCloses.leagueId, leagueId), isNull(leagueWeekCloses.closedAt)))
    .orderBy(desc(leagueWeekCloses.week))
    .limit(1);
  return row ?? null;
}
