import { careers } from '@endzone/database/schema/careers';
import { leagueSeats } from '@endzone/database/schema/leagues';
import type { Database } from '@endzone/database/types';
import { asc, eq } from 'drizzle-orm';

export type WorldKind = { league: false } | { league: true; humanTeamIds: string[] };

export async function readWorldKind(db: Database, careerId: string): Promise<WorldKind> {
  const [career] = await db
    .select({ leagueId: careers.leagueId })
    .from(careers)
    .where(eq(careers.id, careerId));
  if (career?.leagueId == null) return { league: false };
  const seats = await db
    .select({ teamId: leagueSeats.teamId })
    .from(leagueSeats)
    .where(eq(leagueSeats.leagueId, career.leagueId))
    .orderBy(asc(leagueSeats.teamId));
  return { league: true, humanTeamIds: seats.map((seat) => seat.teamId) };
}
