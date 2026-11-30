import { admins } from '@endzone/database/schema/admins';
import { careerGamePoints } from '@endzone/database/schema/careerPoints';
import { users } from '@endzone/database/schema/users';
import type { Database } from '@endzone/database/types';
import { and, eq, inArray, notExists, sql } from 'drizzle-orm';

import type { PointBucket } from '../../domains/ranking/buildBoards/types';
import { weekStartSql } from '../ranking/weekStartSql';

// A member who left the public ranking stays in their friends' group, since they joined it
// knowingly; an admin stays out of every ranking.
export async function readGroupPointBuckets(
  db: Database,
  userIds: string[]
): Promise<PointBucket[]> {
  if (userIds.length === 0) return [];

  const weekStart = weekStartSql();
  return db
    .select({
      userId: careerGamePoints.userId,
      seasonId: careerGamePoints.seasonId,
      weekStart,
      points: sql<number>`sum(${careerGamePoints.points})`.mapWith(Number),
      lastAt: sql<string>`max(${careerGamePoints.recordedAt})`,
    })
    .from(careerGamePoints)
    .innerJoin(users, eq(users.id, careerGamePoints.userId))
    .where(
      and(
        inArray(users.id, userIds),
        notExists(db.select({ id: admins.userId }).from(admins).where(eq(admins.userId, users.id)))
      )
    )
    .groupBy(careerGamePoints.userId, careerGamePoints.seasonId, weekStart);
}
