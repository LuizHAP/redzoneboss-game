import { careerEmployedOffers } from '@endzone/database/schema/careerEmployedOffers';
import type { Database } from '@endzone/database/types';
import { employedOfferForTest } from '@endzone/league/testing/employedOfferForTest';
import { eq } from 'drizzle-orm';
import { beforeEach, describe, expect, it } from 'vitest';

import { answerEmployedOffer } from './answerEmployedOffer';

import type { TeamPlayer } from '@game/server/session/types';
import { careerForTest } from '@game/server/testing/careerForTest';
import { openServerTestDatabase } from '@game/server/testing/serverTestDatabase';
import { teamPlayerForTest } from '@game/server/testing/teamPlayerForTest';
import { serverEventsForTest } from '@game/server/testing/testAnalytics';
import { signOutForTest } from '@game/server/testing/testSession';

describe('answering an offer from a team that fired its coach', () => {
  let db: Database;
  let player: TeamPlayer;
  let offerId: string;

  const status = async (id = offerId) =>
    (await db.select().from(careerEmployedOffers).where(eq(careerEmployedOffers.id, id)))[0]!
      .status;

  beforeEach(async () => {
    db = await openServerTestDatabase();
    player = await teamPlayerForTest(db);
    offerId = (await employedOfferForTest(db, player.career.id, player.career.seasonId)).id;
  });

  it('takes the offer and counts it with the roster strength gap', async () => {
    expect(await answerEmployedOffer({ offerId, answer: 'accept' })).toEqual({
      ok: true,
      data: { status: 'taken' },
    });

    expect(await status()).toBe('taken');
    expect(serverEventsForTest('employed_offer_answered')).toEqual([
      {
        person: expect.objectContaining({ authUserId: player.authUserId }),
        event: 'employed_offer_answered',
        properties: { answer: 'accepted', rank_gap: 8 },
      },
    ]);
  });

  it('declines the offer and counts it', async () => {
    expect(await answerEmployedOffer({ offerId, answer: 'decline' })).toEqual({
      ok: true,
      data: { status: 'declined' },
    });

    expect(await status()).toBe('declined');
    expect(serverEventsForTest('employed_offer_answered')[0]).toMatchObject({
      properties: { answer: 'declined', rank_gap: 8 },
    });
  });

  it("refuses another career's offer and a second answer, counting nothing more", async () => {
    const other = await careerForTest(db, 'team-chi');
    const foreign = await employedOfferForTest(db, other.id, other.seasonId);

    expect(await answerEmployedOffer({ offerId: foreign.id, answer: 'accept' })).toMatchObject({
      ok: false,
      error: 'not_allowed',
      message: 'There is no open offer like that.',
    });
    expect(await status(foreign.id)).toBe('waiting');

    await answerEmployedOffer({ offerId, answer: 'accept' });
    expect(await answerEmployedOffer({ offerId, answer: 'decline' })).toMatchObject({
      ok: false,
      error: 'not_allowed',
    });
    expect(serverEventsForTest('employed_offer_answered')).toHaveLength(1);
  });

  it('refuses invalid input', async () => {
    expect(await answerEmployedOffer({ offerId: '', answer: 'accept' })).toMatchObject({
      ok: false,
      error: 'invalid_input',
    });
    expect(
      await answerEmployedOffer({ offerId, answer: 'maybe' as unknown as 'accept' })
    ).toMatchObject({ ok: false, error: 'invalid_input' });
  });

  it('refuses without a session', async () => {
    signOutForTest();

    expect(await answerEmployedOffer({ offerId, answer: 'accept' })).toEqual({
      ok: false,
      error: 'not_signed_in',
    });
  });
});
