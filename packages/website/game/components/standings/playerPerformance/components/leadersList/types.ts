import type { StatCategoryOption } from '../../statCategories';

import type { StatLeadersRead } from '@game/server/data/stats/types';

export interface LeadersListProps {
  leaders: StatLeadersRead;
  category: StatCategoryOption;
  isBusy?: boolean;
}
