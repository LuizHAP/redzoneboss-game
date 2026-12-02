import { careerGamePoints } from '@endzone/database/schema/careerPoints';
import { careers } from '@endzone/database/schema/careers';
import { games } from '@endzone/database/schema/games';
import type { Database } from '@endzone/database/types';
import { and, eq, notInArray, or, sql } from 'drizzle-orm';
import { v4 as uuidv4 } from 'uuid';

import { careerSeasonForTest } from './careerSeasonForTest';
import { newGroupCode } from '../domains/groups/groupCode/newGroupCode';

interface GroupArrangement {
  ownerId: string;
  name?: string;
  code?: string;
  memberIds?: string[];
}

// The owner and then each member join one minute after the one before, so joined_at orders them.
export async function groupForTest(
  db: Database,
  { ownerId, name = 'Os Amigos', code = newGroupCode(), memberIds = [] }: GroupArrangement
): Promise<{ id: string; code: string }> {
  const id = uuidv4();
  await db.execute(
    sql`insert into groups (id, name, code, owner_id) values (${id}, ${name}, ${code}, ${ownerId})`
  );
  for (const [index, userId] of [ownerId, ...memberIds].entries()) {
    await db.execute(
      sql`insert into group_members (group_id, user_id, joined_at)
          values (${id}, ${userId}, now() - make_interval(mins => ${memberIds.length - index}))`
    );
  }
  return { id, code };
}

// One row for a game of the career's team that has none yet.
export async function pointsForTest(
  db: Database,
  career: { id: string; seasonId: string },
  { points, recordedAt }: { points: number; recordedAt: string }
): Promise<void> {
  const [row] = await db.select().from(careers).where(eq(careers.id, career.id));
  const used = await db
    .select({ gameId: careerGamePoints.gameId })
    .from(careerGamePoints)
    .where(eq(careerGamePoints.careerId, career.id));
  const [game] = await db
    .select({ id: games.id, week: games.week })
    .from(games)
    .where(
      and(
        eq(games.seasonId, career.seasonId),
        or(eq(games.homeTeamId, row!.teamId), eq(games.awayTeamId, row!.teamId)),
        notInArray(games.id, used.length > 0 ? used.map((u) => u.gameId) : [''])
      )
    )
    .orderBy(games.week)
    .limit(1);

  await db.insert(careerGamePoints).values({
    id: uuidv4(),
    careerId: career.id,
    userId: row!.userId!,
    seasonId: career.seasonId,
    teamId: row!.teamId,
    gameId: game!.id,
    seasonWeek: game!.week,
    playoff: false,
    base: points,
    bonus: 0,
    multiplier: 1,
    ratingGap: 0,
    points,
    recordedAt,
  });
}

// A new account with a career on the base schedule; it earns points only when `points` is given.
export async function coachForTest(
  db: Database,
  teamId: string,
  earned?: { points: number; recordedAt: string }
): Promise<{ id: string; seasonId: string; userId: string }> {
  const career = await careerSeasonForTest(db, teamId);
  const [row] = await db.select().from(careers).where(eq(careers.id, career.id));
  if (earned !== undefined) await pointsForTest(db, career, earned);
  return { id: career.id, seasonId: career.seasonId, userId: row!.userId! };
}
