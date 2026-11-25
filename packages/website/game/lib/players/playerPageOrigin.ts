import type { PlayerPageOrigin, PlayerPageQuery } from './types';

import { STAT_CATEGORIES } from '@game/components/standings/playerPerformance/statCategories';
import { gamePaths } from '@game/navigation/gamePaths';

const NEWS_BACK = { href: gamePaths.news, label: '← League news' };

export function playerPageOriginOf(query: PlayerPageQuery): PlayerPageOrigin {
  if (query.from === 'news') return { source: 'news', backLink: NEWS_BACK };
  if (query.from !== 'standings') return { source: 'direct', backLink: NEWS_BACK };
  const category = STAT_CATEGORIES.find((option) => option.key === query.category);
  return {
    source: 'standings',
    backLink: {
      href: category ? gamePaths.standingsLeadersOf(category.key) : gamePaths.standingsLeaders,
      label: '← League leaders',
    },
  };
}
