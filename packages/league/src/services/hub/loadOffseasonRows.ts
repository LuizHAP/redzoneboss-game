import { careerPlayers } from '@endzone/database/schema/careerPlayers';
import { offseasonPlayerChanges } from '@endzone/database/schema/offseasonPlayerChanges';
import { players } from '@endzone/database/schema/players';
import type { Database } from '@endzone/database/types';
import { and, eq } from 'drizzle-orm';
import { alias } from 'drizzle-orm/pg-core';

import type { OffseasonRow } from '../../domains/hub/buildOffseasonSummary/types';
import type { HubGameRow } from '../../domains/hub/toHubGame/types';

const rookies = alias(players, 'rookie');
const rookieCareer = alias(careerPlayers, 'rookie_career');

// What the offseason that opened this season did to the team's players, until its first game.
export async function loadOffseasonRows(
  db: Database,
  season: { id: string; careerId: string | null },
  seasonGames: HubGameRow[],
  teamId: string
): Promise<OffseasonRow[]> {
  const { careerId, id: seasonId } = season;
  const played = seasonGames.some(
    (g) => g.status === 'completed' && (g.homeTeamId === teamId || g.awayTeamId === teamId)
  );
  if (careerId === null || played) return [];
  const rows = await db
    .select({
      change: offseasonPlayerChanges,
      player: players,
      career: careerPlayers,
      rookie: rookies,
      rookieCareer,
    })
    .from(offseasonPlayerChanges)
    .innerJoin(players, eq(players.id, offseasonPlayerChanges.playerId))
    .innerJoin(
      careerPlayers,
      and(eq(careerPlayers.playerId, players.id), eq(careerPlayers.careerId, careerId))
    )
    .leftJoin(rookies, eq(rookies.id, offseasonPlayerChanges.replacedBy))
    .leftJoin(
      rookieCareer,
      and(eq(rookieCareer.playerId, rookies.id), eq(rookieCareer.careerId, careerId))
    )
    .where(
      and(eq(offseasonPlayerChanges.seasonId, seasonId), eq(offseasonPlayerChanges.teamId, teamId))
    );
  return rows.map(({ change, player, career, rookie, rookieCareer: rc }) => ({
    player: {
      id: player.id,
      firstName: player.firstName,
      lastName: player.lastName,
      position: player.position,
      number: player.number,
      overall: change.ratingAfter,
      age: change.age,
    },
    ratingBefore: change.ratingBefore,
    ratingAfter: change.ratingAfter,
    retired: change.retired,
    seasons: career.experience ?? player.experience,
    rookie:
      rookie && rc
        ? {
            id: rookie.id,
            firstName: rookie.firstName,
            lastName: rookie.lastName,
            position: rookie.position,
            number: rookie.number,
            overall: rc.overallRating ?? rookie.overallRating,
            age: rc.age ?? rookie.age,
            isStarter: rc.isStarter,
            depth: rc.depthChartPosition,
          }
        : null,
  }));
}
