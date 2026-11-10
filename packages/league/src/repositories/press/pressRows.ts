import {
  careerPressQuestions,
  type CareerPressQuestion,
} from '@endzone/database/schema/careerPress';
import type { Database } from '@endzone/database/types';
import type { JobTrust } from '@endzone/shared/types/job';
import type { PressTone } from '@endzone/shared/types/press';
import { and, desc, eq, sql } from 'drizzle-orm';

import { PRESS } from '../../domains/press/pressThresholds/pressThresholds';

export async function readLatestQuestion(
  db: Database,
  careerId: string
): Promise<CareerPressQuestion | null> {
  const [row] = await db
    .select()
    .from(careerPressQuestions)
    .where(eq(careerPressQuestions.careerId, careerId))
    .orderBy(desc(careerPressQuestions.createdAt), desc(careerPressQuestions.id))
    .limit(1);
  return row ?? null;
}

export async function expirePending(
  db: Database,
  careerId: string
): Promise<CareerPressQuestion | null> {
  const [row] = await db
    .update(careerPressQuestions)
    .set({ status: 'expired' })
    .where(
      and(eq(careerPressQuestions.careerId, careerId), eq(careerPressQuestions.status, 'pending'))
    )
    .returning();
  return row ?? null;
}

export async function insertQuestion(db: Database, row: CareerPressQuestion): Promise<void> {
  await db.insert(careerPressQuestions).values(row);
}

export async function readPendingForUpdate(
  db: Database,
  careerId: string,
  questionId: string
): Promise<CareerPressQuestion | null> {
  const [row] = await db
    .select()
    .from(careerPressQuestions)
    .where(
      and(
        eq(careerPressQuestions.id, questionId),
        eq(careerPressQuestions.careerId, careerId),
        eq(careerPressQuestions.status, 'pending')
      )
    )
    .for('update')
    .limit(1);
  return row ?? null;
}

// The newest first, any kind of question.
export async function readRecentTones(db: Database, careerId: string): Promise<PressTone[]> {
  const rows = await db
    .select({ tone: careerPressQuestions.tone })
    .from(careerPressQuestions)
    .where(
      and(eq(careerPressQuestions.careerId, careerId), eq(careerPressQuestions.status, 'answered'))
    )
    .orderBy(desc(careerPressQuestions.answeredAt))
    .limit(PRESS.RECENT_ANSWERS);
  return rows.flatMap((row) => (row.tone === null ? [] : [row.tone]));
}

export async function markAnswered(
  db: Database,
  questionId: string,
  answer: { tone: PressTone; effect: JobTrust; repeats: number }
): Promise<void> {
  await db
    .update(careerPressQuestions)
    .set({
      status: 'answered',
      tone: answer.tone,
      ownerDelta: answer.effect.owner,
      fansDelta: answer.effect.fans,
      lockerRoomDelta: answer.effect.lockerRoom,
      repeats: answer.repeats,
      answeredAt: new Date().toISOString(),
    })
    .where(eq(careerPressQuestions.id, questionId));
}

const UNAPPLIED = (careerId: string, seasonId: string, teamId: string) =>
  and(
    eq(careerPressQuestions.careerId, careerId),
    eq(careerPressQuestions.seasonId, seasonId),
    eq(careerPressQuestions.teamId, teamId),
    eq(careerPressQuestions.status, 'answered'),
    eq(careerPressQuestions.applied, false)
  );

export async function readUnappliedEffect(
  db: Database,
  careerId: string,
  seasonId: string,
  teamId: string
): Promise<JobTrust> {
  const [row] = await db
    .select({
      owner: sql<number>`coalesce(sum(${careerPressQuestions.ownerDelta}), 0)`.mapWith(Number),
      fans: sql<number>`coalesce(sum(${careerPressQuestions.fansDelta}), 0)`.mapWith(Number),
      lockerRoom: sql<number>`coalesce(sum(${careerPressQuestions.lockerRoomDelta}), 0)`.mapWith(
        Number
      ),
    })
    .from(careerPressQuestions)
    .where(UNAPPLIED(careerId, seasonId, teamId));
  return row ?? { owner: 0, fans: 0, lockerRoom: 0 };
}

export async function markApplied(
  db: Database,
  careerId: string,
  seasonId: string,
  teamId: string
): Promise<void> {
  await db
    .update(careerPressQuestions)
    .set({ applied: true })
    .where(UNAPPLIED(careerId, seasonId, teamId));
}
