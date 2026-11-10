import type { Database } from '@endzone/database/types';
import type { PressTone, PressView } from '@endzone/shared/types/press';

import { toPressView } from './loadPressQuestion';
import { pressEffect } from '../../domains/press/pressEffect/pressEffect';
import { ConflictError } from '../../errors/apiError';
import {
  markAnswered,
  readLatestQuestion,
  readPendingForUpdate,
  readRecentTones,
} from '../../repositories/press/pressRows';

// Answers a pending question of the career once; the effect reaches the trust at the next game.
export async function answerPressQuestion(
  db: Database,
  careerId: string,
  questionId: string,
  tone: PressTone
): Promise<PressView> {
  return db.transaction(async (tx) => {
    const question = await readPendingForUpdate(tx, careerId, questionId);
    if (question === null) throw ConflictError('There is no open question like that.');
    const { effect, repeats } = pressEffect(
      question.kind,
      tone,
      await readRecentTones(tx, careerId)
    );
    await markAnswered(tx, questionId, { tone, effect, repeats });
    const row = await readLatestQuestion(tx, careerId);
    const view = row === null ? null : toPressView(row);
    if (view === null) throw ConflictError('There is no open question like that.');
    return view;
  });
}
