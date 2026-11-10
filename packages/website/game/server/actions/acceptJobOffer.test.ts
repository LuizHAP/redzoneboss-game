import { careers } from '@endzone/database/schema/careers';
import type { Database } from '@endzone/database/types';
import { eq } from 'drizzle-orm';
import { beforeEach, describe, expect, it } from 'vitest';

import { acceptJobOffer } from './acceptJobOffer';

import { getDismissal } from '@game/server/data/job/getDismissal';
import type { TeamPlayer } from '@game/server/session/types';
import { dismissCareerForTest } from '@game/server/testing/dismissCareerForTest';
import { openServerTestDatabase } from '@game/server/testing/serverTestDatabase';
import { teamPlayerForTest } from '@game/server/testing/teamPlayerForTest';
import { serverEventsForTest } from '@game/server/testing/testAnalytics';

describe('taking a job offer', () => {
  let db: Database;
  let player: TeamPlayer;

  beforeEach(async () => {
    db = await openServerTestDatabase();
    player = await teamPlayerForTest(db);
  });

  it('moves a dismissed coach to the offered team and counts the offer by its place', async () => {
    await dismissCareerForTest(db, player);
    const dismissal = (await getDismissal(player))!;
    const offer = dismissal.offers[1]!;

    expect(await acceptJobOffer({ offerId: offer.id })).toEqual({
      ok: true,
      data: { teamId: offer.team.id },
    });

    const [career] = await db.select().from(careers).where(eq(careers.id, player.career.id));
    expect(career?.teamId).toBe(offer.team.id);
    expect(await getDismissal(player)).toBeNull();
    expect(serverEventsForTest('job_offer_accepted')).toEqual([
      {
        person: expect.objectContaining({ authUserId: player.authUserId, teamId: offer.team.id }),
        event: 'job_offer_accepted',
        properties: {
          position: 2,
          offer_strength_rank: offer.strengthRank,
          week: dismissal.week,
        },
      },
    ]);
  });

  it('refuses a repeat of the same offer, moving nobody and counting nothing more', async () => {
    await dismissCareerForTest(db, player);
    const [offer] = (await getDismissal(player))!.offers;
    await acceptJobOffer({ offerId: offer!.id });

    expect(await acceptJobOffer({ offerId: offer!.id })).toMatchObject({
      ok: false,
      error: 'not_allowed',
    });
    expect(serverEventsForTest('job_offer_accepted')).toHaveLength(1);
  });

  it('refuses an offer that is not the coach to take', async () => {
    expect(await acceptJobOffer({ offerId: 'nobody-offered-this' })).toMatchObject({
      ok: false,
      error: 'not_allowed',
    });
    expect(serverEventsForTest('job_offer_accepted')).toEqual([]);
  });

  it('refuses an empty offer id', async () => {
    expect(await acceptJobOffer({ offerId: '' })).toMatchObject({
      ok: false,
      error: 'invalid_input',
    });
  });

  it('refuses without a session', async () => {
    const { signOutForTest } = await import('@game/server/testing/testSession');
    signOutForTest();

    expect(await acceptJobOffer({ offerId: 'x' })).toEqual({ ok: false, error: 'not_signed_in' });
  });
});
