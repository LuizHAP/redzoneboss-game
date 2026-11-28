import type { Database } from '@endzone/database/types';
import { sql } from 'drizzle-orm';
import { beforeAll, describe, expect, it } from 'vitest';

import { readPublicSeasonCard } from './readPublicSeasonCard';

import type { TeamPlayer } from '@game/server/session/types';
import { openServerTestDatabase } from '@game/server/testing/serverTestDatabase';
import { teamPlayerForTest } from '@game/server/testing/teamPlayerForTest';

const CARD = 'k3Vx9_aB-0zQwErTyUiq2L';

describe('reading a season card for its public page', () => {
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

  it("answers a live card's frozen facts and its owner", async () => {
    expect(await readPublicSeasonCard(CARD)).toEqual({
      id: CARD,
      ownerId: player.userId,
      facts: {
        username: 'mestre_do_blitz',
        year: 2026,
        wins: 12,
        losses: 4,
        ties: 1,
        pointsFor: 410,
        pointsAgainst: 320,
        finish: 'champion',
        city: 'Orange County',
        rankingPosition: 12,
      },
    });
  });

  it.each([
    ['an unknown id', 'aaaaaaaaaaaaaaaaaaaaaa'],
    ['a malformed id', "x' or '1'='1"],
  ])('answers nothing for %s', async (_label, cardId) => {
    expect(await readPublicSeasonCard(cardId)).toBeNull();
  });
});
