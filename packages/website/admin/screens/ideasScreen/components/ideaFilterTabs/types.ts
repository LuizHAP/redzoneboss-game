import type { IdeaModeration } from '@endzone/shared/types/ideas';

import type { IdeaFilter } from '@admin/lib/ideas/ideaFilters';

export interface IdeaFilterTabsProps {
  filter: IdeaFilter;
  counts: Record<IdeaModeration, number>;
}
