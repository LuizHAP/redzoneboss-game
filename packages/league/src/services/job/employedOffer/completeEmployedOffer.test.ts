import { careerEmployedOffers } from '@endzone/database/schema/careerEmployedOffers';
import { careers } from '@endzone/database/schema/careers';
import { seasons } from '@endzone/database/schema/seasons';
import { createTestDatabase } from '@endzone/database/testing/testDatabase';
import type { Database } from '@endzone/database/types';
import { eq } from 'drizzle-orm';
import { beforeEach, describe, expect, it } from 'vitest';

import { completeEmployedOffer } from './completeEmployedOffer';
import { moveCareerToOfferedTeam } from './moveCareerToOfferedTeam';
import { careerSeasonForTest } from '../../../testing/careerSeasonForTest';
import { employedOfferForTest } from '../../../testing/employedOfferForTest';

let db: Database;
let careerId: string;
let season: { id: string; careerId: string | null };

const row = async () => (await db.select().from(careerEmployedOffers))[0]!;
const careerTeam = async () =>
  (await db.select().from(careers).where(eq(careers.id, careerId)))[0]!.teamId;

beforeEach(async () => {
  db = await createTestDatabase();
  const career = await careerSeasonForTest(db, 'team-gb');
  careerId = career.id;
  const [found] = await db.select().from(seasons).where(eq(seasons.id, career.seasonId));
  season = { id: found!.id, careerId };
});

describe('completeEmployedOffer', () => {
  it('expires a waiting offer, returns its facts and moves nothing', async () => {
    await employedOfferForTest(db, careerId, season.id);

    const facts = await completeEmployedOffer(db, season, 'season_completed');

    expect(facts).toEqual({ rankGap: 8, jobScore: 62 });
    expect(await row()).toMatchObject({ status: 'expired', movedAt: null });
    expect(await careerTeam()).toBe('team-gb');
  });

  it('moves the career to the team of a taken offer when the season completes', async () => {
    await employedOfferForTest(db, careerId, season.id, { status: 'taken' });

    expect(await completeEmployedOffer(db, season, 'season_completed')).toBeNull();

    expect(await row()).toMatchObject({ status: 'taken' });
    expect((await row()).movedAt).not.toBeNull();
    expect(await careerTeam()).toBe('team-kc');
  });

  it('leaves a declined offer alone and the career where it is', async () => {
    await employedOfferForTest(db, careerId, season.id, { status: 'declined' });

    expect(await completeEmployedOffer(db, season, 'season_completed')).toBeNull();

    expect((await row()).status).toBe('declined');
    expect(await careerTeam()).toBe('team-gb');
  });

  it('does nothing unless the season was completed', async () => {
    await employedOfferForTest(db, careerId, season.id, { status: 'taken' });

    expect(await completeEmployedOffer(db, season, 'round_scheduled')).toBeNull();
    expect(await completeEmployedOffer(db, season, null)).toBeNull();
    expect(await careerTeam()).toBe('team-gb');
    expect((await row()).movedAt).toBeNull();
  });
});

describe('moveCareerToOfferedTeam', () => {
  it('moves the career to the team of a taken offer, once', async () => {
    await employedOfferForTest(db, careerId, season.id, { status: 'taken' });

    expect(await moveCareerToOfferedTeam(db, careerId, season.id)).toBe('team-kc');
    expect(await moveCareerToOfferedTeam(db, careerId, season.id)).toBeNull();

    expect(await careerTeam()).toBe('team-kc');
    expect((await row()).movedAt).not.toBeNull();
  });

  it('moves nothing for a waiting, declined or expired offer', async () => {
    for (const status of ['waiting', 'declined', 'expired'] as const) {
      await db.delete(careerEmployedOffers);
      await employedOfferForTest(db, careerId, season.id, { status });

      expect(await moveCareerToOfferedTeam(db, careerId, season.id)).toBeNull();
    }
    expect(await careerTeam()).toBe('team-gb');
  });
});
