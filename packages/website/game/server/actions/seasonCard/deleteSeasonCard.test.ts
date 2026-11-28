import type { Database } from '@endzone/database/types';
import { takeMark } from '@endzone/league/services/fastForward/fastForwardMark/fastForwardMark';
import { beforeEach, describe, expect, it } from 'vitest';

import { createSeasonCard } from './createSeasonCard';
import { deleteSeasonCard } from './deleteSeasonCard';

import { readPublicSeasonCard } from '@game/server/data/seasonCard/readPublicSeasonCard';
import { seasonCardExists } from '@game/server/data/seasonCard/seasonCardExists';
import { answerSeasonCardImage } from '@game/server/seasonCard/answerSeasonCardImage';
import type { TeamPlayer } from '@game/server/session/types';
import { dismissCareerForTest } from '@game/server/testing/dismissCareerForTest';
import { playerForTest } from '@game/server/testing/playerForTest';
import {
  completeSeasonForTest,
  storedSeasonCardsForTest,
} from '@game/server/testing/seasonCardForTest';
import { openServerTestDatabase } from '@game/server/testing/serverTestDatabase';
import { signUpForTest } from '@game/server/testing/signUpForTest';
import { teamPlayerForTest } from '@game/server/testing/teamPlayerForTest';
import { serverEventsForTest } from '@game/server/testing/testAnalytics';
import { closeGameForTest } from '@game/server/testing/testGameFlag';
import { signOutForTest } from '@game/server/testing/testSession';

const OTHER = '7a1c2b3a-0000-4000-8000-0000000000ee';
const ADMIN = '7a1c2b3a-0000-4000-8000-0000000096c1';

describe('deleting the season card', () => {
  let db: Database;
  let player: TeamPlayer;
  let cardId: string;

  beforeEach(async () => {
    db = await openServerTestDatabase();
    player = await teamPlayerForTest(db);
    await completeSeasonForTest(db, player);
    const created = await createSeasonCard();
    if (!created.ok) throw new Error(`the card was not created: ${created.error}`);
    cardId = created.data.id;
  });

  it('removes the card, so its page and both images are gone, and counts it', async () => {
    expect(await deleteSeasonCard({ cardId, place: 'central' })).toEqual({
      ok: true,
      data: { deleted: true },
    });

    expect(await storedSeasonCardsForTest(db)).toEqual([]);
    expect(await readPublicSeasonCard(cardId)).toBeNull();
    expect(await seasonCardExists(cardId)).toBe(false);
    expect((await answerSeasonCardImage(cardId, 'square')).status).toBe(404);
    expect((await answerSeasonCardImage(cardId, 'story')).status).toBe(404);
    expect(serverEventsForTest('card_deleted')).toEqual([
      { person: player, event: 'card_deleted', properties: { card_id: cardId, place: 'central' } },
    ]);
  });

  it("refuses another coach's delete, keeps the card and sends nothing", async () => {
    await signUpForTest(db, OTHER, 'team-sea');
    await playerForTest(OTHER);

    expect(await deleteSeasonCard({ cardId, place: 'card_page' })).toEqual({
      ok: false,
      error: 'not_allowed',
      message: 'This card is not yours',
    });
    expect(await storedSeasonCardsForTest(db)).toHaveLength(1);
    expect(serverEventsForTest('card_deleted')).toEqual([]);
  });

  it('refuses a malformed id', async () => {
    expect(await deleteSeasonCard({ cardId: 'not-a-card', place: 'central' })).toEqual(
      expect.objectContaining({ ok: false, error: 'invalid_input' })
    );
    expect(await storedSeasonCardsForTest(db)).toHaveLength(1);
  });

  it('lets a dismissed coach delete', async () => {
    await dismissCareerForTest(db, player);
    await playerForTest(player.authUserId);

    expect(await deleteSeasonCard({ cardId, place: 'card_page' })).toEqual({
      ok: true,
      data: { deleted: true },
    });
  });

  it("keeps the old card's image gone after a new card is made", async () => {
    await deleteSeasonCard({ cardId, place: 'central' });

    const again = await createSeasonCard();

    if (!again.ok) throw new Error(`the card was not created again: ${again.error}`);
    expect(again.data.id).not.toBe(cardId);
    expect((await answerSeasonCardImage(cardId, 'square')).status).toBe(404);
  });

  it('lets the owner delete while the game is closed to them', async () => {
    closeGameForTest();

    expect(await deleteSeasonCard({ cardId, place: 'card_page' })).toEqual({
      ok: true,
      data: { deleted: true },
    });
    expect(await storedSeasonCardsForTest(db)).toEqual([]);
  });

  it('lets the owner delete while an admin fast-forwards the career', async () => {
    const now = new Date();
    await takeMark(
      db,
      player.career.id,
      {
        adminUserId: ADMIN,
        target: { kind: 'superBowl' },
        fromYear: 2026,
        fromWeek: 1,
        startedAt: now.toISOString(),
        touchedAt: now.toISOString(),
      },
      now
    );

    expect(await deleteSeasonCard({ cardId, place: 'card_page' })).toEqual({
      ok: true,
      data: { deleted: true },
    });
    expect(await storedSeasonCardsForTest(db)).toEqual([]);
  });

  it('still needs a signed-in session', async () => {
    signOutForTest();

    expect(await deleteSeasonCard({ cardId, place: 'card_page' })).toEqual({
      ok: false,
      error: 'not_signed_in',
    });
    expect(await storedSeasonCardsForTest(db)).toHaveLength(1);
  });
});
