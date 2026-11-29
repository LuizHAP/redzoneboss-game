import { careerEmployedOffers } from '@endzone/database/schema/careerEmployedOffers';
import { careerSeasonGoals } from '@endzone/database/schema/careerJob';
import { careers } from '@endzone/database/schema/careers';
import { createTestDatabase } from '@endzone/database/testing/testDatabase';
import type { Database } from '@endzone/database/types';
import { eq } from 'drizzle-orm';
import { beforeEach, describe, expect, it } from 'vitest';

import { answerEmployedOffer } from './answerEmployedOffer';
import { careerSeasonForTest } from '../../../testing/careerSeasonForTest';
import { employedOfferForTest } from '../../../testing/employedOfferForTest';

const CLOSED = 'There is no open offer like that.';
let db: Database;
let careerId: string;
let seasonId: string;
let offerId: string;

const offer = async () =>
  (await db.select().from(careerEmployedOffers).where(eq(careerEmployedOffers.id, offerId)))[0]!;
const careerTeam = async () =>
  (await db.select().from(careers).where(eq(careers.id, careerId)))[0]!.teamId;

beforeEach(async () => {
  db = await createTestDatabase();
  const career = await careerSeasonForTest(db, 'team-gb');
  careerId = career.id;
  seasonId = career.seasonId;
  offerId = (await employedOfferForTest(db, careerId, seasonId)).id;
});

describe('answerEmployedOffer', () => {
  it('declines the offer and changes nothing else', async () => {
    const goalsBefore = await db.select().from(careerSeasonGoals);

    const result = await answerEmployedOffer(db, careerId, offerId, 'decline');

    expect(result).toEqual({ rankGap: 8, jobScore: 62, answer: 'declined' });
    expect(await offer()).toMatchObject({ status: 'declined', movedAt: null });
    expect((await offer()).answeredAt).not.toBeNull();
    expect(await careerTeam()).toBe('team-gb');
    expect(await db.select().from(careerSeasonGoals)).toEqual(goalsBefore);
  });

  it('takes the offer and still moves nothing', async () => {
    const result = await answerEmployedOffer(db, careerId, offerId, 'accept');

    expect(result).toMatchObject({ answer: 'accepted' });
    expect(await offer()).toMatchObject({ status: 'taken', movedAt: null });
    expect(await careerTeam()).toBe('team-gb');
  });

  it('refuses a second answer, another career and an offer that is no longer waiting', async () => {
    await answerEmployedOffer(db, careerId, offerId, 'accept');
    const other = await careerSeasonForTest(db, 'team-chi');
    const fresh = await employedOfferForTest(db, other.id, other.seasonId);

    await expect(answerEmployedOffer(db, careerId, offerId, 'decline')).rejects.toThrow(CLOSED);
    await expect(answerEmployedOffer(db, careerId, fresh.id, 'accept')).rejects.toThrow(CLOSED);
    await db
      .update(careerEmployedOffers)
      .set({ status: 'expired' })
      .where(eq(careerEmployedOffers.id, fresh.id));
    await expect(answerEmployedOffer(db, other.id, fresh.id, 'accept')).rejects.toThrow(CLOSED);
  });
});
