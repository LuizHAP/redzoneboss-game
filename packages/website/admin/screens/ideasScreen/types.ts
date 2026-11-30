import type { AdminIdea, IdeaModeration } from '@endzone/shared/types/ideas';

import type { IdeaFilter } from '@admin/lib/ideas/ideaFilters';

export interface IdeasScreenProps {
  filter: IdeaFilter;
  ideas: AdminIdea[];
  counts: Record<IdeaModeration, number>;
}
