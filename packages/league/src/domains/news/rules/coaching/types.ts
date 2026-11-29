import type { JobGoal } from '@endzone/shared/types/job';

import type { NewsTeam, TeamRecord } from '../../types';

export type CoachingKind = 'ai_job_score' | 'ai_owner' | 'black_monday' | 'losing_streak';

export interface CoachingFact {
  teamId: string;
  kind: CoachingKind;
  record: TeamRecord;
  goal: JobGoal;
}

export interface CoachingNewsInput {
  seasonId: string;
  week: number;
  facts: CoachingFact[];
  teams: Map<string, NewsTeam>;
}
