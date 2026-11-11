import type { RankingRow } from '@endzone/shared/types/ranking';

export type RankingChangeTone = 'up' | 'down' | 'flat';

export interface RankingChangeView {
  label: string;
  spoken: string;
  tone: RankingChangeTone;
}

function places(count: number): string {
  return `${count} ${count === 1 ? 'place' : 'places'}`;
}

export function rankingChange(change: RankingRow['change']): RankingChangeView {
  if (change === 'new') return { label: 'New', spoken: 'New on the board', tone: 'flat' };
  if (change > 0) return { label: `▲ ${change}`, spoken: `Up ${places(change)}`, tone: 'up' };
  if (change < 0) {
    return { label: `▼ ${-change}`, spoken: `Down ${places(-change)}`, tone: 'down' };
  }
  return { label: '–', spoken: 'No change', tone: 'flat' };
}

export function rankingChangeSentence(change: RankingRow['change']): string {
  if (change === 'new') return 'New on this board.';
  if (change > 0) return `Up ${places(change)} since last week.`;
  if (change < 0) return `Down ${places(-change)} since last week.`;
  return 'No change since last week.';
}
