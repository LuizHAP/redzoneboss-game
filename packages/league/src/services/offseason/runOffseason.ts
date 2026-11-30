import { careers } from '@endzone/database/schema/careers';
import { seasons } from '@endzone/database/schema/seasons';
import type { Database } from '@endzone/database/types';
import { createRandomGenerator } from '@endzone/engine/randomGenerator';
import type { Player } from '@endzone/shared/types/player';
import { and, count, eq } from 'drizzle-orm';

import { applyPlayerChanges } from './applyPlayerChanges';
import { loadOffseasonPlayers } from './loadOffseasonPlayers';
import { openNextSeason } from './openNextSeason';
import { recordOffseasonChanges } from './recordOffseasonChanges';
import { retirePlayers } from './retirePlayers';
import type { NextSeason } from './types';
import { offseasonSeed } from '../../domains/offseason/offseasonSeed';
import { planOffseason } from '../../domains/offseason/planOffseason/planOffseason';
import {
  planCoachExpirations,
  type CoachRenewals,
} from '../../domains/renewal/planCoachExpirations/planCoachExpirations';
import { BadRequestError } from '../../errors/apiError';
import { freePlayers } from '../../repositories/market/marketRows';
import { clearRenewals } from '../../repositories/renewal/renewalRows';
import { createDraft } from '../draft/createDraft';
import { healCareerInjuries } from '../injury/healCareerInjuries';
import { startNewTeamSeason } from '../job/employedOffer/startNewTeamSeason';
import { releaseExpiring } from '../market/releaseExpiring';
import { carryHeldMarketNews } from '../news/carryHeldMarketNews';
import { recordRenewalNews } from '../news/recordRenewalNews';
import { PlayerDevelopmentService } from '../playerDevelopment/playerDevelopment';
import { scheduleSeason } from '../schedule/scheduleSeason';

async function seasonNumber(tx: Database, careerId: string): Promise<number> {
  const [row] = await tx.select({ n: count() }).from(seasons).where(eq(seasons.careerId, careerId));
  return row?.n ?? 1;
}

// Moves a career from a completed season to the next year, changing only that career's players.
export async function runOffseason(
  tx: Database,
  careerId: string,
  completedSeasonId: string,
  options: { coachRenewals: CoachRenewals }
): Promise<NextSeason> {
  // Two starts of the same season wait on this row, so the second sees the first one's season.
  const [completed] = await tx
    .select()
    .from(seasons)
    .where(eq(seasons.id, completedSeasonId))
    .for('update');
  if (completed?.careerId !== careerId || completed.status !== 'completed') {
    throw BadRequestError('The season is not over yet');
  }
  const [existing] = await tx
    .select()
    .from(seasons)
    .where(and(eq(seasons.careerId, careerId), eq(seasons.year, completed.year + 1)));
  if (existing) {
    return {
      seasonId: existing.id,
      year: existing.year,
      seasonNumber: await seasonNumber(tx, careerId),
      opened: false,
      playersLeft: 0,
    };
  }

  const random = createRandomGenerator(offseasonSeed(`offseason:${careerId}:${completed.year}`));
  const potential = new PlayerDevelopmentService();
  const [career] = await tx.select().from(careers).where(eq(careers.id, careerId)).limit(1);
  const planned = planOffseason(
    await loadOffseasonPlayers(tx, careerId, completed.id),
    (player) =>
      potential.calculatePotential({
        position: player.position,
        overallRating: player.rating,
        age: player.age,
        experience: player.experience,
      } as Player).potentialCeiling,
    random
  );
  const { changes, freed } = planCoachExpirations(
    planned,
    career?.teamId ?? '',
    options.coachRenewals
  );
  await applyPlayerChanges(tx, careerId, changes);
  await retirePlayers(tx, careerId, changes);
  if (career) {
    await releaseExpiring(tx, careerId, career.teamId, changes);
  }
  await freePlayers(tx, careerId, freed);
  await clearRenewals(tx, careerId);

  const next = await openNextSeason(tx, completed);
  await startNewTeamSeason(tx, careerId, completed.id, next.id);
  await healCareerInjuries(tx, careerId);
  await recordOffseasonChanges(tx, next.id, changes);
  await scheduleSeason(tx, next);
  await createDraft(tx, {
    careerId,
    completedSeasonId: completed.id,
    seasonId: next.id,
    year: next.year,
  });
  await recordRenewalNews(tx, { seasonId: next.id, changes, freed });
  await carryHeldMarketNews(tx, completed, next.id);
  return {
    seasonId: next.id,
    year: next.year,
    seasonNumber: await seasonNumber(tx, careerId),
    opened: true,
    playersLeft: freed.length,
  };
}
