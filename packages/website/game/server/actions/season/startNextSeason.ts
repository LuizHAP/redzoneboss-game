'use server';

import { seasons } from '@endzone/database/schema/seasons';
import { runOffseason } from '@endzone/league/services/offseason/runOffseason';
import { eq } from 'drizzle-orm';
import { z } from 'zod';

import { ActionRefusal } from '../actionRefusal';
import { playerAction } from '../playerAction';
import type { ActionResult } from '../types';

import { captureServerEvent } from '@game/server/analytics/captureServerEvent';
import { getDatabase } from '@game/server/db/database';

const startNextSeasonInput = z.object({});

const run = playerAction(
  startNextSeasonInput,
  async (player) => {
    if (player.career === null) {
      throw new ActionRefusal('not_allowed', 'Choose a team first');
    }
    const career = player.career;
    const db = getDatabase();
    const [season] = await db.select().from(seasons).where(eq(seasons.id, career.seasonId));
    if (season?.status !== 'completed') {
      throw new ActionRefusal('not_allowed', 'The season is not over yet');
    }
    const next = await db.transaction((tx) =>
      runOffseason(tx, career.id, career.seasonId, { coachRenewals: 'decided' })
    );
    if (next.opened) {
      captureServerEvent(player, 'season_started', {
        year: next.year,
        season_number: next.seasonNumber,
      });
      if (next.playersLeft > 0) {
        captureServerEvent(player, 'renewal_players_left', { count: next.playersLeft });
      }
    }
    return { seasonId: next.seasonId, year: next.year };
  },
  { name: 'startNextSeason', soloOnly: true }
);

export async function startNextSeason(): Promise<ActionResult<{ seasonId: string; year: number }>> {
  return run({});
}
