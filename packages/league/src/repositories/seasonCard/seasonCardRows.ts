import {
  seasonCardCreations,
  seasonCards,
  type SeasonCard,
} from '@endzone/database/schema/seasonCards';
import { users } from '@endzone/database/schema/users';
import type { Database } from '@endzone/database/types';
import { and, count, eq, gt, lt } from 'drizzle-orm';

export async function lockAccount(tx: Database, userId: string): Promise<void> {
  await tx.select({ id: users.id }).from(users).where(eq(users.id, userId)).for('update');
}

export async function insertSeasonCard(
  tx: Database,
  row: typeof seasonCards.$inferInsert
): Promise<SeasonCard> {
  const [inserted] = await tx.insert(seasonCards).values(row).returning();
  return inserted!;
}

export async function selectSeasonCardById(
  db: Database,
  cardId: string
): Promise<SeasonCard | null> {
  const [row] = await db.select().from(seasonCards).where(eq(seasonCards.id, cardId));
  return row ?? null;
}

export async function selectSeasonCardByCareerSeason(
  db: Database,
  careerId: string,
  seasonId: string
): Promise<SeasonCard | null> {
  const [row] = await db
    .select()
    .from(seasonCards)
    .where(and(eq(seasonCards.careerId, careerId), eq(seasonCards.seasonId, seasonId)));
  return row ?? null;
}

export async function countCreationsSince(
  tx: Database,
  userId: string,
  since: Date
): Promise<number> {
  const [row] = await tx
    .select({ n: count() })
    .from(seasonCardCreations)
    .where(
      and(
        eq(seasonCardCreations.userId, userId),
        gt(seasonCardCreations.createdAt, since.toISOString())
      )
    );
  return row?.n ?? 0;
}

export async function insertCreation(tx: Database, userId: string, at: Date): Promise<void> {
  await tx.insert(seasonCardCreations).values({ userId, createdAt: at.toISOString() });
}

export async function deleteCreationsBefore(
  tx: Database,
  userId: string,
  before: Date
): Promise<void> {
  await tx
    .delete(seasonCardCreations)
    .where(
      and(
        eq(seasonCardCreations.userId, userId),
        lt(seasonCardCreations.createdAt, before.toISOString())
      )
    );
}

export async function deleteOwnedSeasonCard(
  db: Database,
  cardId: string,
  userId: string
): Promise<boolean> {
  const deleted = await db
    .delete(seasonCards)
    .where(and(eq(seasonCards.id, cardId), eq(seasonCards.userId, userId)))
    .returning({ id: seasonCards.id });
  return deleted.length > 0;
}
