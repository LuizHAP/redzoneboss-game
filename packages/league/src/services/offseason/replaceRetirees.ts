import { careerPlayers, type CareerPlayer } from '@endzone/database/schema/careerPlayers';
import { players } from '@endzone/database/schema/players';
import type { Database } from '@endzone/database/types';
import { and, eq, inArray } from 'drizzle-orm';
import { v4 as uuidv4 } from 'uuid';

import { rookieContext } from './rookieContext';
import { generateRookie } from '../../domains/offseason/generateRookie/generateRookie';
import type { PlayerChange } from '../../domains/offseason/planOffseason/types';
import type { Random } from '../../domains/offseason/types';

// Retires the planned players and puts a rookie in each one's team slot. Returns retiree → rookie.
export async function replaceRetirees(
  tx: Database,
  careerId: string,
  changes: PlayerChange[],
  random: Random
): Promise<Map<string, string>> {
  const retirees = changes.filter((change) => change.retires).map((change) => change.player);
  if (retirees.length === 0) return new Map();

  await tx
    .update(careerPlayers)
    .set({ status: 'retired', teamId: null, isStarter: false, depthChartPosition: null })
    .where(
      and(
        eq(careerPlayers.careerId, careerId),
        inArray(
          careerPlayers.playerId,
          retirees.map((r) => r.playerId)
        )
      )
    );

  const context = await rookieContext(tx, careerId);
  const rookies = retirees
    .filter((retiree) => retiree.teamId !== null)
    .map((retiree) => ({
      retireeId: retiree.playerId,
      id: uuidv4(),
      rookie: generateRookie({ ...retiree, teamId: retiree.teamId! }, context, random),
    }));
  if (rookies.length === 0) return new Map();

  await tx.insert(players).values(
    rookies.map(({ id, rookie }) => ({
      ...rookie,
      id,
      careerId,
      // The rookie's team and roster status live in career_players, like every career player's.
      teamId: null,
      status: 'active' as const,
      position: rookie.position as (typeof players.$inferInsert)['position'],
    }))
  );
  await tx.insert(careerPlayers).values(
    rookies.map(({ id, rookie }) => ({
      careerId,
      playerId: id,
      teamId: rookie.teamId,
      status: rookie.status as CareerPlayer['status'],
      salary: rookie.salary,
      contractYears: rookie.contractYears,
      isStarter: rookie.isStarter,
      depthChartPosition: rookie.depthChartPosition,
      age: rookie.age,
      experience: rookie.experience,
      overallRating: rookie.overallRating,
    }))
  );
  return new Map(rookies.map(({ retireeId, id }) => [retireeId, id]));
}
