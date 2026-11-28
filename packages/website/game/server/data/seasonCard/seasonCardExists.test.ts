import type { Database } from '@endzone/database/types';
import { sql } from 'drizzle-orm';
import { beforeAll, describe, expect, it } from 'vitest';

import { seasonCardExists } from './seasonCardExists';

import type { TeamPlayer } from '@game/server/session/types';
import { openServerTestDatabase } from '@game/server/testing/serverTestDatabase';
import { teamPlayerForTest } from '@game/server/testing/teamPlayerForTest';

const CARD = 'k3Vx9_aB-0zQwErTyUiq2L';

describe('checking a season card exists, for the proxy', () => {
  let db: Database;
  let player: TeamPlayer;

  beforeAll(async () => {
    db = await openServerTestDatabase();
    player = await teamPlayerForTest(db);
    await db.execute(sql`
      insert into season_cards (id, user_id, career_id, season_id, username, year, wins, losses,
        ties, points_for, points_against, finish, city, ranking_position)
      values (${CARD}, ${player.userId}, ${player.career.id}, ${player.career.seasonId},
        'mestre_do_blitz', 2026, 12, 4, 1, 410, 320, 'champion', 'Orange County', 12)`);
  });

  it('answers true for a live card', async () => {
    expect(await seasonCardExists(CARD)).toBe(true);
  });

  it.each([
    ['an unknown id', 'aaaaaaaaaaaaaaaaaaaaaa'],
    ['a malformed id', "x' or '1'='1"],
  ])('answers false for %s', async (_label, cardId) => {
    expect(await seasonCardExists(cardId)).toBe(false);
  });
});
