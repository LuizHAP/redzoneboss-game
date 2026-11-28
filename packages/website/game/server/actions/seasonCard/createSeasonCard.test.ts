import type { Database } from '@endzone/database/types';
import { sql } from 'drizzle-orm';
import { beforeEach, describe, expect, it } from 'vitest';

import { createSeasonCard } from './createSeasonCard';

import type { TeamPlayer } from '@game/server/session/types';
import { playerForTest } from '@game/server/testing/playerForTest';
import {
  completeSeasonForTest,
  storedSeasonCardsForTest,
} from '@game/server/testing/seasonCardForTest';
import { openServerTestDatabase } from '@game/server/testing/serverTestDatabase';
import { teamPlayerForTest } from '@game/server/testing/teamPlayerForTest';
import { serverEventsForTest } from '@game/server/testing/testAnalytics';
import { signOutForTest } from '@game/server/testing/testSession';

describe('creating the season card from the Central', () => {
  let db: Database;
  let player: TeamPlayer;

  beforeEach(async () => {
    db = await openServerTestDatabase();
    player = await teamPlayerForTest(db);
  });

  it('refuses before the season is over and sends nothing', async () => {
    expect(await createSeasonCard()).toEqual({
      ok: false,
      error: 'not_allowed',
      message: 'The season is not over yet',
    });
    expect(await storedSeasonCardsForTest(db)).toEqual([]);
    expect(serverEventsForTest('card_generated')).toEqual([]);
  });

  it('stores the card once the season is complete and counts it', async () => {
    await completeSeasonForTest(db, player);

    const answer = await createSeasonCard();

    const [row] = await storedSeasonCardsForTest(db);
    expect(answer).toEqual({ ok: true, data: { id: row!.id, year: 2026 } });
    expect(row!.user_id).toBe(player.userId);
    expect(serverEventsForTest('card_generated')).toEqual([
      {
        person: player,
        event: 'card_generated',
        properties: { card_id: row!.id, year: 2026, finish: 'divisional', ranked: false },
      },
    ]);
  });

  it('answers the same card again and sends nothing more', async () => {
    await completeSeasonForTest(db, player);
    const first = await createSeasonCard();

    expect(await createSeasonCard()).toEqual(first);
    expect(await storedSeasonCardsForTest(db)).toHaveLength(1);
    expect(serverEventsForTest('card_generated')).toHaveLength(1);
  });

  it('refuses over the daily limit, storing and sending nothing', async () => {
    await completeSeasonForTest(db, player);
    for (let made = 0; made < 10; made += 1) {
      await db.execute(sql`insert into season_card_creations (user_id) values (${player.userId})`);
    }

    expect(await createSeasonCard()).toEqual({
      ok: false,
      error: 'not_allowed',
      message: 'Too many cards today. Try again tomorrow.',
    });
    expect(await storedSeasonCardsForTest(db)).toEqual([]);
    expect(serverEventsForTest('card_generated')).toEqual([]);
  });

  it('refuses until the coach has chosen a username, pointing to where to choose it', async () => {
    await completeSeasonForTest(db, player);
    await db.execute(sql`update users set username_chosen = false where id = ${player.userId}`);
    await playerForTest(player.authUserId);

    expect(await createSeasonCard()).toEqual({
      ok: false,
      error: 'not_allowed',
      message: 'Choose your username before creating a card',
      code: 'username_not_chosen',
    });
    expect(await storedSeasonCardsForTest(db)).toEqual([]);
    expect(serverEventsForTest('card_generated')).toEqual([]);
  });

  it('refuses a signed-out visitor', async () => {
    signOutForTest();

    expect(await createSeasonCard()).toEqual({ ok: false, error: 'not_signed_in' });
  });
});
