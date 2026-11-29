import type { CoachFiring } from '@endzone/database/schema/coachFirings';
import type { Database } from '@endzone/database/types';
import type { DismissalReason } from '@endzone/shared/types/job';

import { buildCoachingNews } from '../../../domains/news/rules/coaching/coachingNews';
import type { CoachingFact } from '../../../domains/news/rules/coaching/types';
import { readGoal } from '../../../repositories/job/jobRows';
import { loadTeamNames } from '../../../repositories/news/loadNewsNames';
import { loadRecordsBefore } from '../../../repositories/news/loadRecordsBefore';
import { insertNews } from '../../../repositories/news/newsRows';

export interface PlayerDismissal {
  careerId: string;
  teamId: string;
  reason: DismissalReason;
}

// Written straight through insertNews: a firing must never lose its place to the week's limit.
export async function writeCoachingNews(
  tx: Database,
  input: {
    seasonId: string;
    week: number;
    firings: CoachFiring[];
    dismissal: PlayerDismissal | null;
  }
): Promise<void> {
  const { seasonId, week, firings, dismissal } = input;
  const facts: CoachingFact[] = firings.map((firing) => ({
    teamId: firing.teamId,
    kind: firing.reason === 'owner' ? 'ai_owner' : 'ai_job_score',
    record: { wins: firing.wins, losses: firing.losses, ties: firing.ties },
    goal: firing.goal,
  }));
  if (dismissal !== null) {
    const goal = await readGoal(tx, dismissal.careerId, seasonId, dismissal.teamId);
    const records = await loadRecordsBefore(tx, seasonId, week + 1);
    facts.push({
      teamId: dismissal.teamId,
      kind: dismissal.reason,
      record: records.get(dismissal.teamId) ?? { wins: 0, losses: 0, ties: 0 },
      goal: goal?.goal ?? 'playoffs',
    });
  }
  if (facts.length === 0) return;
  const items = buildCoachingNews({ seasonId, week, facts, teams: await loadTeamNames(tx) });
  await insertNews(tx, seasonId, week, items);
}
