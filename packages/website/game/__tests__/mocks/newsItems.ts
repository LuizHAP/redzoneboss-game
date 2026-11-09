import type { HubNewsItem } from '@endzone/shared/types/news';

import { hubTeams } from './hubSnapshot';

export function makeNewsItem(overrides: Partial<HubNewsItem> = {}): HubNewsItem {
  return {
    id: 'news-1',
    week: 8,
    type: 'result',
    importance: 1,
    title: 'Packers beat Chiefs 22–14',
    body: 'Green Bay won at home.',
    teamIds: [],
    playerIds: [],
    yours: false,
    teams: [hubTeams.GB!, hubTeams.KC!],
    ...overrides,
  };
}
