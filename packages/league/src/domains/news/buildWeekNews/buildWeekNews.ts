import { MAX_INJURY_NEWS_PER_WEEK, MAX_NEWS_PER_WEEK } from '../newsThresholds/newsThresholds';
import { blowoutNews } from '../rules/blowout/blowout';
import { closeFinishNews } from '../rules/closeFinish/closeFinish';
import { injuryNews } from '../rules/injury/injury';
import { overtimeWinNews } from '../rules/overtimeWin/overtimeWin';
import { performanceNews } from '../rules/performance/performance';
import { playoffPictureNews } from '../rules/playoffPicture/playoffPicture';
import { recordNews } from '../rules/record/record';
import { upsetNews } from '../rules/upset/upset';
import type { BuiltNews, NewsDraft, WeekNewsInput } from '../types';

const RULES = [
  upsetNews,
  overtimeWinNews,
  blowoutNews,
  closeFinishNews,
  recordNews,
  performanceNews,
  playoffPictureNews,
  injuryNews,
];

function mergeByFact(drafts: NewsDraft[]): NewsDraft[] {
  const byFact = new Map<string, NewsDraft>();
  for (const draft of drafts) {
    const kept = byFact.get(draft.factKey);
    if (!kept || draft.importance > kept.importance) byFact.set(draft.factKey, draft);
  }
  return [...byFact.values()];
}

export function buildWeekNews(input: WeekNewsInput): BuiltNews[] {
  const merged = mergeByFact(RULES.flatMap((rule) => rule(input)));
  merged.sort(
    (a, b) =>
      b.importance - a.importance ||
      Number(a.type === 'injury') - Number(b.type === 'injury') ||
      a.type.localeCompare(b.type) ||
      a.subject.localeCompare(b.subject)
  );
  let injuryStories = 0;
  const capped = merged.filter(
    (draft) =>
      draft.type !== 'injury' ||
      (input.yourTeamId !== null && draft.teamIds.includes(input.yourTeamId)) ||
      ++injuryStories <= MAX_INJURY_NEWS_PER_WEEK
  );
  return capped.slice(0, MAX_NEWS_PER_WEEK).map(({ subject, factKey: _factKey, ...draft }) => ({
    ...draft,
    dedupeKey: `${input.seasonId}:${input.week}:${draft.type}:${subject}`,
  }));
}
