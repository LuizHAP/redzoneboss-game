import { careerPlayers } from '@endzone/database/schema/careerPlayers';
import { players } from '@endzone/database/schema/players';
import { seasons } from '@endzone/database/schema/seasons';
import type { Database } from '@endzone/database/types';
import { autoCompleteDraft } from '@endzone/league/services/draft/autoCompleteDraft';
import { and, eq, inArray } from 'drizzle-orm';
import { beforeEach, describe, expect, it } from 'vitest';

import { draftClosedGuard } from './draftClosedGuard';
import { startNextSeason } from '../season/startNextSeason';

import type { TeamPlayer } from '@game/server/session/types';
import { openServerTestDatabase } from '@game/server/testing/serverTestDatabase';
import { teamPlayerForTest } from '@game/server/testing/teamPlayerForTest';

const LONG = 120_000;

describe('the week 1 guard of the game actions', () => {
  let db: Database;
  let player: TeamPlayer;
  let seasonId: string;

  beforeEach(async () => {
    db = await openServerTestDatabase();
    player = await teamPlayerForTest(db);
    const leaving = await db
      .select({ id: careerPlayers.playerId })
      .from(careerPlayers)
      .innerJoin(players, eq(players.id, careerPlayers.playerId))
      .where(
        and(
          eq(careerPlayers.careerId, player.career.id),
          eq(careerPlayers.teamId, player.career.teamId),
          inArray(players.position, ['WR', 'CB', 'DE'])
        )
      );
    await db
      .update(careerPlayers)
      .set({ contractYears: 1 })
      .where(
        and(
          eq(careerPlayers.careerId, player.career.id),
          inArray(
            careerPlayers.playerId,
            leaving.map((row) => row.id)
          )
        )
      );
    await db
      .update(seasons)
      .set({ status: 'completed' })
      .where(eq(seasons.id, player.career.seasonId));
    const started = await startNextSeason();
    if (!started.ok) throw new Error(started.message);
    seasonId = started.data.seasonId;
  }, LONG);

  it(
    'refuses with draft_open while the draft is open',
    async () => {
      await expect(draftClosedGuard(seasonId)).rejects.toMatchObject({
        error: 'not_allowed',
        code: 'draft_open',
      });
    },
    LONG
  );

  it(
    'refuses with roster_short, saying what is missing, when the players who left took the roster under 46',
    async () => {
      await db.transaction((tx) => autoCompleteDraft(tx, player.career.id, seasonId));

      await expect(draftClosedGuard(seasonId)).rejects.toMatchObject({
        error: 'not_allowed',
        code: 'roster_short',
        reason: expect.stringMatching(/^Your roster is not ready for week 1: it needs 46 active/),
      });
    },
    LONG
  );
});
