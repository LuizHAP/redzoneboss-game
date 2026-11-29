import {
  careerEmployedOffers,
  type CareerEmployedOffer,
} from '@endzone/database/schema/careerEmployedOffers';
import type { Database } from '@endzone/database/types';
import { and, eq, isNull } from 'drizzle-orm';

export async function insertEmployedOffer(
  db: Database,
  row: CareerEmployedOffer
): Promise<CareerEmployedOffer | null> {
  const [inserted] = await db
    .insert(careerEmployedOffers)
    .values(row)
    .onConflictDoNothing()
    .returning();
  return inserted ?? null;
}

export async function readWaitingOfferForUpdate(
  tx: Database,
  careerId: string,
  offerId: string
): Promise<CareerEmployedOffer | null> {
  const [row] = await tx
    .select()
    .from(careerEmployedOffers)
    .where(
      and(
        eq(careerEmployedOffers.id, offerId),
        eq(careerEmployedOffers.careerId, careerId),
        eq(careerEmployedOffers.status, 'waiting')
      )
    )
    .for('update')
    .limit(1);
  return row ?? null;
}

export async function setOfferAnswer(
  tx: Database,
  offerId: string,
  status: 'taken' | 'declined'
): Promise<void> {
  await tx
    .update(careerEmployedOffers)
    .set({ status, answeredAt: new Date().toISOString() })
    .where(eq(careerEmployedOffers.id, offerId));
}

export async function readOfferOfSeason(
  db: Database,
  careerId: string,
  seasonId: string
): Promise<CareerEmployedOffer | null> {
  const [row] = await db
    .select()
    .from(careerEmployedOffers)
    .where(
      and(eq(careerEmployedOffers.careerId, careerId), eq(careerEmployedOffers.seasonId, seasonId))
    )
    .limit(1);
  return row ?? null;
}

export async function readTakenOffer(
  tx: Database,
  careerId: string,
  seasonId: string
): Promise<CareerEmployedOffer | null> {
  const row = await readOfferOfSeason(tx, careerId, seasonId);
  return row?.status === 'taken' ? row : null;
}

export async function markMoved(tx: Database, offerId: string): Promise<void> {
  await tx
    .update(careerEmployedOffers)
    .set({ movedAt: new Date().toISOString() })
    .where(and(eq(careerEmployedOffers.id, offerId), isNull(careerEmployedOffers.movedAt)));
}

export async function expireWaiting(
  tx: Database,
  careerId: string,
  seasonId: string
): Promise<CareerEmployedOffer | null> {
  const [row] = await tx
    .update(careerEmployedOffers)
    .set({ status: 'expired' })
    .where(
      and(
        eq(careerEmployedOffers.careerId, careerId),
        eq(careerEmployedOffers.seasonId, seasonId),
        eq(careerEmployedOffers.status, 'waiting')
      )
    )
    .returning();
  return row ?? null;
}
