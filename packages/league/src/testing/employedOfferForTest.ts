import {
  careerEmployedOffers,
  type CareerEmployedOffer,
} from '@endzone/database/schema/careerEmployedOffers';
import type { Database } from '@endzone/database/types';

export async function employedOfferForTest(
  db: Database,
  careerId: string,
  seasonId: string,
  overrides: Partial<CareerEmployedOffer> = {}
): Promise<CareerEmployedOffer> {
  const row: CareerEmployedOffer = {
    id: crypto.randomUUID(),
    careerId,
    seasonId,
    teamId: 'team-kc',
    strengthRank: 4,
    ownStrengthRank: 12,
    wins: 3,
    losses: 14,
    ties: 0,
    goal: 'contend',
    jobScore: 62,
    status: 'waiting',
    createdAt: new Date().toISOString(),
    answeredAt: null,
    movedAt: null,
    ...overrides,
  };
  await db.insert(careerEmployedOffers).values(row);
  return row;
}
