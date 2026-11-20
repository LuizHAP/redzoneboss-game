import { careerPlayers } from '@endzone/database/schema/careerPlayers';
import { playerStats } from '@endzone/database/schema/playerStats';
import type { Database } from '@endzone/database/types';
import { and, eq, isNotNull, ne } from 'drizzle-orm';

import type { OffseasonPlayer } from '../../domains/offseason/planOffseason/types';
import { rosterOf } from '../../repositories/roster/rosterOf';

// Every player still in the career, with the regular-season games each played in the season.
export async function loadOffseasonPlayers(
  tx: Database,
  careerId: string,
  seasonId: string
): Promise<OffseasonPlayer[]> {
  const roster = rosterOf(tx, { careerId });
  const rows = await tx
    .select({
      playerId: roster.id,
      position: roster.position,
      teamId: roster.teamId,
      status: roster.status,
      number: roster.number,
      age: roster.age,
      experience: roster.experience,
      rating: roster.overallRating,
      contractYears: roster.contractYears,
      isStarter: roster.isStarter,
      depthChartPosition: roster.depthChartPosition,
      gamesPlayed: playerStats.gamesPlayed,
    })
    .from(roster)
    .leftJoin(
      playerStats,
      and(eq(playerStats.playerId, roster.id), eq(playerStats.seasonId, seasonId))
    )
    .where(ne(roster.status, 'retired'));
  const renewals = await tx
    .select({
      playerId: careerPlayers.playerId,
      salary: careerPlayers.renewalSalary,
      years: careerPlayers.renewalYears,
    })
    .from(careerPlayers)
    .where(and(eq(careerPlayers.careerId, careerId), isNotNull(careerPlayers.renewalSalary)));
  const renewed = new Map(renewals.map((row) => [row.playerId, row]));
  return rows.map((row) => ({
    ...row,
    gamesPlayed: row.gamesPlayed ?? 0,
    renewalSalary: renewed.get(row.playerId)?.salary ?? null,
    renewalYears: renewed.get(row.playerId)?.years ?? null,
  }));
}
