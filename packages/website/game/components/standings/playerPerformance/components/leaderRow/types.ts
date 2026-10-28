import type { StatCategoryOption } from '../../statCategories';

import type { StatLeader } from '@game/server/data/stats/types';

export interface LeaderRowProps {
  player: StatLeader;
  rank: number;
  category: StatCategoryOption;
  isOwn: boolean;
  onPlayerClick?: (playerId: string) => void;
}
