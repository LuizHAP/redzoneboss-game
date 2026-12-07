import type { Ref } from 'react';

import type { StatCategoryOption } from '../../statCategories';

import type { TeamMarkTeam } from '@game/components/team/teamMark/types';
import type { LeaderEntry } from '@game/server/data/stats/types';

export interface LeaderRowProps {
  entry: LeaderEntry;
  team: TeamMarkTeam | null;
  category: StatCategoryOption;
  isOwn: boolean;
  href: string;
  rowRef?: Ref<HTMLLIElement> | undefined;
}
