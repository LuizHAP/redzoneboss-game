import type { JobGoal } from '@endzone/shared/types/job';

import type { CoachingFact, CoachingNewsInput } from './types';
import { formatRecord, teamFullName, teamNickname } from '../../newsFormat/newsFormat';
import type { BuiltNews } from '../../types';

const GOAL_PHRASES: Record<JobGoal, string> = {
  contend: 'contend for the title',
  playoffs: 'make the playoffs',
  above_500: 'finish above .500',
  rebuild: 'rebuild the roster',
};

function bodyOf(fact: CoachingFact, full: string, week: number): string {
  const record = formatRecord(fact.record);
  const short = `${full} finished ${record}, short of the goal to ${GOAL_PHRASES[fact.goal]}.`;
  switch (fact.kind) {
    case 'ai_job_score':
      return `${short} Trust in the head coach had run out across the building, and the team made a change.`;
    case 'ai_owner':
      return `${short} The owner lost patience with the head coach and made a change.`;
    case 'black_monday':
      return `${short} The head coach was let go on Black Monday.`;
    case 'losing_streak':
      return `${full} let the head coach go in week ${week} at ${record}, after a losing streak.`;
  }
}

export function buildCoachingNews(input: CoachingNewsInput): BuiltNews[] {
  return input.facts.flatMap((fact) => {
    const nickname = teamNickname(input.teams, fact.teamId);
    const full = teamFullName(input.teams, fact.teamId);
    if (nickname === null || full === null) return [];
    const own = fact.kind === 'black_monday' || fact.kind === 'losing_streak';
    return [
      {
        type: 'coaching',
        importance: own ? 3 : 2,
        title: `${nickname} fire their head coach`,
        body: bodyOf(fact, full, input.week),
        teamIds: [fact.teamId],
        playerIds: [],
        gameId: null,
        dedupeKey: `${input.seasonId}:${input.week}:coaching:${fact.teamId}`,
      } satisfies BuiltNews,
    ];
  });
}
