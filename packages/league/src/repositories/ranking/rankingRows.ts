import { admins } from '@endzone/database/schema/admins';
import { careerGamePoints, type CareerGamePoints } from '@endzone/database/schema/careerPoints';
import { careers } from '@endzone/database/schema/careers';
import { teams } from '@endzone/database/schema/teams';
import { users } from '@endzone/database/schema/users';
import type { Database } from '@endzone/database/types';
import { and, desc, eq, inArray, notExists, sql } from 'drizzle-orm';

import { toHubTeamSummary } from '../../domains/hub/toHubGame/toHubTeamSummary';
import type { PointBucket, RankedUser } from '../../domains/ranking/buildBoards/types';

export async function insertPoints(db: Database, row: CareerGamePoints): Promise<void> {
  await db.insert(careerGamePoints).values(row).onConflictDoNothing();
}

// One row per visible user, season and calendar week (Monday, UTC). Admins and users who left the
// ranking never reach it.
export async function readPointBuckets(db: Database): Promise<PointBucket[]> {
  const weekStart = sql<string>`to_char(date_trunc('week', (${careerGamePoints.recordedAt})::timestamptz at time zone 'UTC'), 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"')`;
  const rows = await db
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
        eq(users.showInRanking, true),
        notExists(db.select({ id: admins.userId }).from(admins).where(eq(admins.userId, users.id)))
      )
    )
    .groupBy(careerGamePoints.userId, careerGamePoints.seasonId, weekStart);
  return rows;
}

// The name and the team of each user: the team of the active career, else of the latest one.
export async function readRankedUsers(
  db: Database,
  userIds: string[]
): Promise<Map<string, RankedUser>> {
  if (userIds.length === 0) return new Map();
  const names = await db
    .select({ id: users.id, username: users.username })
    .from(users)
    .where(inArray(users.id, userIds));
  const careerRows = await db
    .select({ userId: careers.userId, teamId: careers.teamId })
    .from(careers)
    .where(inArray(careers.userId, userIds))
    .orderBy(desc(sql`${careers.status} = 'active'`), desc(careers.startedAt));
  const teamOf = new Map<string, string>();
  for (const row of careerRows) if (!teamOf.has(row.userId)) teamOf.set(row.userId, row.teamId);
  const teamRows = await db
    .select()
    .from(teams)
    .where(inArray(teams.id, [...new Set(teamOf.values())]));
  const summaries = new Map(teamRows.map((team) => [team.id, toHubTeamSummary(team)]));
  return new Map(
    names.map((user) => [
      user.id,
      { username: user.username, team: summaries.get(teamOf.get(user.id) ?? '') ?? null },
    ])
  );
}

export async function updateVisibility(
  db: Database,
  userId: string,
  visible: boolean
): Promise<void> {
  await db.update(users).set({ showInRanking: visible }).where(eq(users.id, userId));
}

export async function readVisibility(db: Database, userId: string): Promise<boolean> {
  const [row] = await db
    .select({ visible: users.showInRanking })
    .from(users)
    .where(eq(users.id, userId))
    .limit(1);
  return row?.visible ?? true;
}
