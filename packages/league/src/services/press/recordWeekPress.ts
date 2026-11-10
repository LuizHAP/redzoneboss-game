import type { Database } from '@endzone/database/types';
import type { PressKind } from '@endzone/shared/types/press';

import { openPressQuestion } from './openPressQuestion';
import { pressKind } from '../../domains/press/pressKind/pressKind';
import { expirePending } from '../../repositories/press/pressRows';
import type { WeekJobResult } from '../job/recordWeekJob';

export interface WeekPressResult {
  opened: PressKind | null;
  expired: PressKind | null;
}

const NOTHING: WeekPressResult = { opened: null, expired: null };

// Call it right after recordWeekJob: a game of the career team replaces the pending question with
// one about that game, a dismissal only closes it, and a bye changes nothing.
export async function recordWeekPress(db: Database, job: WeekJobResult): Promise<WeekPressResult> {
  const game = job.game;
  if (game === null) return NOTHING;
  if (job.dismissal !== null) {
    return { opened: null, expired: (await expirePending(db, game.careerId))?.kind ?? null };
  }
  const kind = pressKind(game);
  const { expired } = await openPressQuestion(db, {
    careerId: game.careerId,
    seasonId: game.seasonId,
    teamId: game.teamId,
    kind,
    week: game.week,
    facts: {
      opponent: game.opponent,
      pointsFor: game.pointsFor,
      pointsAgainst: game.pointsAgainst,
      home: game.home,
      streak: game.streakAfter,
    },
  });
  return { opened: kind, expired };
}
