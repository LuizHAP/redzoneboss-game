import type { HubNewsItem } from '@endzone/shared/types/news';

export interface NewsWeekGroup {
  week: number;
  items: HubNewsItem[];
}

export function groupNewsByWeek(items: HubNewsItem[]): NewsWeekGroup[] {
  const groups: NewsWeekGroup[] = [];
  for (const item of items) {
    const last = groups[groups.length - 1];
    if (last?.week === item.week) last.items.push(item);
    else groups.push({ week: item.week, items: [item] });
  }
  return groups;
}
