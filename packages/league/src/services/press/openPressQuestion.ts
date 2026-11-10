import type { CareerPressQuestion } from '@endzone/database/schema/careerPress';
import type { Database } from '@endzone/database/types';
import type { PressFacts, PressKind } from '@endzone/shared/types/press';
import { v4 as uuidv4 } from 'uuid';

import { expirePending, insertQuestion } from '../../repositories/press/pressRows';

export interface OpenedQuestion {
  id: string;
  /** The kind of the question this one replaced, if it was never answered */
  expired: PressKind | null;
}

export async function openPressQuestion(
  db: Database,
  question: {
    careerId: string;
    seasonId: string;
    teamId: string;
    kind: PressKind;
    week: number;
    facts: PressFacts;
  }
): Promise<OpenedQuestion> {
  const expired = await expirePending(db, question.careerId);
  const row: CareerPressQuestion = {
    id: uuidv4(),
    ...question,
    status: 'pending',
    tone: null,
    ownerDelta: null,
    fansDelta: null,
    lockerRoomDelta: null,
    repeats: null,
    applied: false,
    createdAt: new Date().toISOString(),
    answeredAt: null,
  };
  await insertQuestion(db, row);
  return { id: row.id, expired: expired?.kind ?? null };
}
