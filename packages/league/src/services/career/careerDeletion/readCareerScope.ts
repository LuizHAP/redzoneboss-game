import { careers } from '@endzone/database/schema/careers';
import { seasons } from '@endzone/database/schema/seasons';
import type { Database } from '@endzone/database/types';
import { desc, eq, inArray } from 'drizzle-orm';

import type { CareerScope } from './types';
import { CareerBusyError } from '../../../errors/careerBusyError';
import { isMarkHeld } from '../../fastForward/fastForwardMark/fastForwardMark';
import type { FastForwardMark } from '../../fastForward/types';
import type { DeletedCareers } from '../types';

// The rows are locked so a market, trade or offseason write of the same career waits for the delete.
// The mark is read after the lock: an admin's run that started after the player was verified still holds it.
export async function readCareerScope(
  tx: Database,
  userId: string
): Promise<{ scope: CareerScope; active: DeletedCareers['active'] }> {
  const owned = await tx
    .select({
      id: careers.id,
      teamId: careers.teamId,
      status: careers.status,
      mark: careers.fastForward,
    })
    .from(careers)
    .where(eq(careers.userId, userId))
    .for('update');
  const now = new Date();
  if (owned.some((row) => isMarkHeld(row.mark as FastForwardMark | null, now))) {
    throw new CareerBusyError();
  }
  const careerIds = owned.map((row) => row.id);
  if (careerIds.length === 0) {
    return { scope: { careerIds, seasonIds: [] }, active: null };
  }
  const ownedSeasons = await tx
    .select({
      id: seasons.id,
      careerId: seasons.careerId,
      year: seasons.year,
      week: seasons.currentWeek,
    })
    .from(seasons)
    .where(inArray(seasons.careerId, careerIds))
    .orderBy(desc(seasons.year));
  const activeCareer = owned.find((row) => row.status === 'active');
  const current = ownedSeasons.find((row) => row.careerId === activeCareer?.id);
  return {
    scope: { careerIds, seasonIds: ownedSeasons.map((row) => row.id) },
    active:
      activeCareer === undefined || current === undefined
        ? null
        : {
            careerId: activeCareer.id,
            teamId: activeCareer.teamId,
            year: current.year,
            week: current.week ?? 0,
          },
  };
}
