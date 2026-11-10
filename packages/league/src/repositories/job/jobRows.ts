import {
  careerDismissals,
  careerJobOffers,
  careerJobStandings,
  careerSeasonGoals,
  type CareerDismissal,
  type CareerJobOffer,
  type CareerJobStanding,
  type CareerSeasonGoal,
} from '@endzone/database/schema/careerJob';
import type { Database } from '@endzone/database/types';
import { and, asc, desc, eq, isNull } from 'drizzle-orm';

export async function readGoal(
  db: Database,
  careerId: string,
  seasonId: string,
  teamId: string
): Promise<CareerSeasonGoal | null> {
  const [row] = await db
    .select()
    .from(careerSeasonGoals)
    .where(
      and(
        eq(careerSeasonGoals.careerId, careerId),
        eq(careerSeasonGoals.seasonId, seasonId),
        eq(careerSeasonGoals.teamId, teamId)
      )
    )
    .limit(1);
  return row ?? null;
}

export async function insertGoal(db: Database, row: CareerSeasonGoal): Promise<void> {
  await db.insert(careerSeasonGoals).values(row).onConflictDoNothing();
}

export function readLatestStandings(
  db: Database,
  careerId: string,
  seasonId: string,
  teamId: string,
  limit: number
): Promise<CareerJobStanding[]> {
  return db
    .select()
    .from(careerJobStandings)
    .where(
      and(
        eq(careerJobStandings.careerId, careerId),
        eq(careerJobStandings.seasonId, seasonId),
        eq(careerJobStandings.teamId, teamId)
      )
    )
    .orderBy(desc(careerJobStandings.week))
    .limit(limit);
}

export async function standingExists(
  db: Database,
  careerId: string,
  gameId: string
): Promise<boolean> {
  const rows = await db
    .select({ id: careerJobStandings.id })
    .from(careerJobStandings)
    .where(and(eq(careerJobStandings.careerId, careerId), eq(careerJobStandings.gameId, gameId)))
    .limit(1);
  return rows.length > 0;
}

export async function insertStanding(db: Database, row: CareerJobStanding): Promise<void> {
  await db.insert(careerJobStandings).values(row).onConflictDoNothing();
}

export async function readOpenDismissal(
  db: Database,
  careerId: string
): Promise<CareerDismissal | null> {
  const [row] = await db
    .select()
    .from(careerDismissals)
    .where(and(eq(careerDismissals.careerId, careerId), isNull(careerDismissals.resolvedAt)))
    .limit(1);
  return row ?? null;
}

export async function insertDismissal(
  db: Database,
  dismissal: CareerDismissal,
  offers: CareerJobOffer[]
): Promise<void> {
  await db.insert(careerDismissals).values(dismissal);
  await db.insert(careerJobOffers).values(offers);
}

export function readOffers(db: Database, dismissalId: string): Promise<CareerJobOffer[]> {
  return db
    .select()
    .from(careerJobOffers)
    .where(eq(careerJobOffers.dismissalId, dismissalId))
    .orderBy(asc(careerJobOffers.position));
}
