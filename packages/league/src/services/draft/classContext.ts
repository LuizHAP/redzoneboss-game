import { careerPlayers } from '@endzone/database/schema/careerPlayers';
import { players } from '@endzone/database/schema/players';
import type { Database } from '@endzone/database/types';
import { avg, eq, isNull } from 'drizzle-orm';

import type { ClassContext } from '../../domains/draft/draftClass/types';

const AVERAGE_BUILD = { height: 74, weight: 240 };

// What a new draft class is drawn from: the league's builds and colleges, and the career's names.
export async function classContext(
  tx: Database,
  careerId: string
): Promise<Omit<ClassContext, 'ceilingOf'>> {
  const [builds, colleges, names] = await Promise.all([
    tx
      .select({
        position: players.position,
        height: avg(players.height),
        weight: avg(players.weight),
      })
      .from(players)
      .where(isNull(players.careerId))
      .groupBy(players.position),
    tx.selectDistinct({ college: players.college }).from(players).where(isNull(players.careerId)),
    tx
      .select({ firstName: players.firstName, lastName: players.lastName })
      .from(players)
      .innerJoin(careerPlayers, eq(careerPlayers.playerId, players.id))
      .where(eq(careerPlayers.careerId, careerId)),
  ]);
  const byPosition = new Map(
    builds.map((b) => [
      b.position,
      { height: Math.round(Number(b.height)), weight: Math.round(Number(b.weight)) },
    ])
  );
  return {
    bodyOf: (position) => byPosition.get(position as never) ?? AVERAGE_BUILD,
    colleges: colleges.map((row) => row.college).sort(),
    takenNames: new Set(names.map((n) => `${n.firstName} ${n.lastName}`.toLowerCase())),
  };
}
