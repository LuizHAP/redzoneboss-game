import { leagueSeats, type LeagueSeat } from '@endzone/database/schema/leagues';
import { teams } from '@endzone/database/schema/teams';
import { users } from '@endzone/database/schema/users';
import type { Database } from '@endzone/database/types';
import { and, asc, count, eq } from 'drizzle-orm';

export interface SeatWithUser extends LeagueSeat {
  username: string;
}

export async function insertSeat(
  tx: Database,
  seat: { leagueId: string; userId: string; teamId: string }
): Promise<LeagueSeat | null> {
  const [inserted] = await tx.insert(leagueSeats).values(seat).onConflictDoNothing().returning();
  return inserted ?? null;
}

export async function selectSeats(db: Database, leagueId: string): Promise<SeatWithUser[]> {
  const rows = await db
    .select({ seat: leagueSeats, username: users.username })
    .from(leagueSeats)
    .innerJoin(users, eq(users.id, leagueSeats.userId))
    .where(eq(leagueSeats.leagueId, leagueId))
    .orderBy(asc(leagueSeats.takenAt), asc(leagueSeats.userId));
  return rows.map((row) => ({ ...row.seat, username: row.username }));
}

export async function selectSeatOf(db: Database, userId: string): Promise<LeagueSeat | null> {
  const [row] = await db.select().from(leagueSeats).where(eq(leagueSeats.userId, userId));
  return row ?? null;
}

export async function setReadyWeek(
  tx: Database,
  seat: { leagueId: string; userId: string },
  week: number | null
): Promise<void> {
  await tx
    .update(leagueSeats)
    .set({ readyWeek: week, readyAt: week === null ? null : new Date().toISOString() })
    .where(and(eq(leagueSeats.leagueId, seat.leagueId), eq(leagueSeats.userId, seat.userId)));
}

export async function setPlaying(tx: Database, userId: string, playing: boolean): Promise<void> {
  await tx.update(leagueSeats).set({ playing }).where(eq(leagueSeats.userId, userId));
}

export async function deleteSeat(
  tx: Database,
  seat: { leagueId: string; userId: string }
): Promise<boolean> {
  const deleted = await tx
    .delete(leagueSeats)
    .where(and(eq(leagueSeats.leagueId, seat.leagueId), eq(leagueSeats.userId, seat.userId)))
    .returning({ userId: leagueSeats.userId });
  return deleted.length > 0;
}

export async function countSeats(db: Database, leagueId: string): Promise<number> {
  const [row] = await db
    .select({ total: count() })
    .from(leagueSeats)
    .where(eq(leagueSeats.leagueId, leagueId));
  return row?.total ?? 0;
}

export async function isClubHeld(db: Database, leagueId: string, teamId: string): Promise<boolean> {
  const [row] = await db
    .select({ userId: leagueSeats.userId })
    .from(leagueSeats)
    .where(and(eq(leagueSeats.leagueId, leagueId), eq(leagueSeats.teamId, teamId)));
  return row !== undefined;
}

export async function clubExists(db: Database, teamId: string): Promise<boolean> {
  const [row] = await db.select({ id: teams.id }).from(teams).where(eq(teams.id, teamId));
  return row !== undefined;
}
