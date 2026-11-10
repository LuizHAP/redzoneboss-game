import type { CareerPressQuestion } from '@endzone/database/schema/careerPress';
import type { Database } from '@endzone/database/types';
import type { PressFacts, PressView } from '@endzone/shared/types/press';

import { buildPressQuestion } from '../../domains/press/buildPressQuestion/buildPressQuestion';
import { REPEAT_FACTORS } from '../../domains/press/pressThresholds/pressThresholds';
import { readLatestQuestion } from '../../repositories/press/pressRows';

export function toPressView(row: CareerPressQuestion): PressView | null {
  if (row.status === 'expired') return null;
  const built = buildPressQuestion(row.id, row.kind, row.facts as PressFacts);
  const chosen = row.tone === null ? undefined : built.answers.find((a) => a.tone === row.tone);
  const repeats = row.repeats ?? 0;
  return {
    id: row.id,
    status: row.status,
    kind: row.kind,
    week: row.week,
    question: built.question,
    answers: built.answers,
    answered:
      row.status === 'answered' && chosen !== undefined
        ? {
            tone: chosen.tone,
            text: chosen.text,
            effect: {
              owner: row.ownerDelta ?? 0,
              fans: row.fansDelta ?? 0,
              lockerRoom: row.lockerRoomDelta ?? 0,
            },
            repeats,
            factor: REPEAT_FACTORS[repeats] ?? REPEAT_FACTORS[REPEAT_FACTORS.length - 1]!,
          }
        : null,
  };
}

// The pending question, or the latest answered one until the next game replaces it.
export async function loadPressQuestion(db: Database, careerId: string): Promise<PressView | null> {
  const row = await readLatestQuestion(db, careerId);
  return row === null ? null : toPressView(row);
}
