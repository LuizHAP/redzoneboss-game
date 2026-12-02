import { admins } from '@endzone/database/schema/admins';
import { careers } from '@endzone/database/schema/careers';
import { seasons } from '@endzone/database/schema/seasons';
import { teams } from '@endzone/database/schema/teams';
import { users } from '@endzone/database/schema/users';
import type { Database } from '@endzone/database/types';
import { and, asc, eq, type SQL } from 'drizzle-orm';

import type { AdminCareer } from './types';
import { isMarkHeld } from '../fastForwardMark/fastForwardMark';
import type { FastForwardMark } from '../types';

async function readCareers(
  db: Database,
  where: SQL | undefined,
  now: Date
): Promise<AdminCareer[]> {
  // Ordered by year within a career, so the last row of a career is its current season.
  const rows = await db
    .select({
      careerId: careers.id,
      ownerUserId: careers.userId,
      ownerUsername: users.username,
      adminUserId: admins.userId,
      teamId: careers.teamId,
      teamName: teams.name,
      teamCity: teams.city,
      mark: careers.fastForward,
      seasonId: seasons.id,
      year: seasons.year,
      week: seasons.currentWeek,
      totalWeeks: seasons.totalWeeks,
      stage: seasons.status,
    })
    .from(careers)
    .innerJoin(users, eq(users.id, careers.userId))
    .leftJoin(admins, eq(admins.userId, careers.userId))
    .innerJoin(teams, eq(teams.id, careers.teamId))
    .innerJoin(seasons, eq(seasons.careerId, careers.id))
    .where(where)
    .orderBy(asc(users.username), asc(careers.id), asc(seasons.year));

  const latest = new Map<string, (typeof rows)[number]>();
  for (const row of rows) latest.set(row.careerId, row);
  return [...latest.values()].map((row) => {
    const mark = (row.mark as FastForwardMark | null) ?? null;
    return {
      careerId: row.careerId,
      ownerUserId: row.ownerUserId!,
      ownerUsername: row.ownerUsername,
      ownerIsAdmin: row.adminUserId !== null,
      teamId: row.teamId,
      teamName: `${row.teamCity} ${row.teamName}`,
      position: {
        seasonId: row.seasonId,
        year: row.year,
        week: row.week ?? 1,
        totalWeeks: row.totalWeeks,
        stage: row.stage,
      },
      mark,
      held: isMarkHeld(mark, now),
    };
  });
}

export function listCareers(db: Database, now: Date): Promise<AdminCareer[]> {
  return readCareers(db, eq(careers.status, 'active'), now);
}

export async function readAdminCareer(
  db: Database,
  careerId: string,
  now: Date
): Promise<AdminCareer | null> {
  const [career] = await readCareers(
    db,
    and(eq(careers.id, careerId), eq(careers.status, 'active')),
    now
  );
  return career ?? null;
}
