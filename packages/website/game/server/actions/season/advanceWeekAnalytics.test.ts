import { games } from '@endzone/database/schema/games';
import type { Database } from '@endzone/database/types';
import { eq } from 'drizzle-orm';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { advanceWeek } from './advanceWeek';

import type { TeamPlayer } from '@game/server/session/types';
import { openServerTestDatabase } from '@game/server/testing/serverTestDatabase';
import { teamPlayerForTest } from '@game/server/testing/teamPlayerForTest';

vi.mock('@game/server/analytics/sendSeasonTransition', () => ({
  sendSeasonTransition: () => Promise.reject(new Error('analytics read failed')),
}));

describe('advancing the week when the analytics read fails', () => {
  let db: Database;
  let player: TeamPlayer;

  beforeEach(async () => {
    db = await openServerTestDatabase();
    player = await teamPlayerForTest(db);
    vi.spyOn(console, 'error').mockImplementation(() => {});
  });

  it('still answers with the week it moved to', async () => {
    await db
      .update(games)
      .set({ status: 'completed', homeScore: 20, awayScore: 10 })
      .where(eq(games.seasonId, player.career.seasonId));

    expect(await advanceWeek({ week: 17 })).toEqual({
      ok: true,
      data: { currentWeek: 18, transition: 'playoffs_started' },
    });
  });
});
