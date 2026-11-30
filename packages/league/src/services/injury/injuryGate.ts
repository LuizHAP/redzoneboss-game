import { seasons } from '@endzone/database/schema/seasons';
import type { Database } from '@endzone/database/types';
import { desc, eq } from 'drizzle-orm';

import { irMoveBlockedBy } from './irRules';
import { markInjuredReserve } from './placeOnInjuredReserve';
import { seasonInjuryOfPlayer } from '../../repositories/injury/injuryRows';
import type { CurrentWeek } from '../../repositories/injury/types';

// What the roster service asks about injuries for a career's team.
export interface InjuryGate {
  blockedBy(playerId: string, from: string, to: string): Promise<string | null>;
  placedOnReserve(playerId: string): Promise<void>;
}

async function currentWeekOf(db: Database, careerId: string): Promise<CurrentWeek> {
  const [season] = await db
    .select({ id: seasons.id, currentWeek: seasons.currentWeek })
    .from(seasons)
    .where(eq(seasons.careerId, careerId))
    .orderBy(desc(seasons.createdAt))
    .limit(1);
  return { seasonId: season?.id ?? '', week: season?.currentWeek ?? 1 };
}

export function createInjuryGate(db: Database, careerId: string): InjuryGate {
  return {
    async blockedBy(playerId, from, to) {
      const current = await currentWeekOf(db, careerId);
      const injury = await seasonInjuryOfPlayer(db, careerId, playerId, current);
      return irMoveBlockedBy(from, to, injury);
    },
    async placedOnReserve(playerId) {
      const current = await currentWeekOf(db, careerId);
      await markInjuredReserve(db, careerId, playerId, current.week);
    },
  };
}
