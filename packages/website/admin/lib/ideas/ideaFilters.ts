import { IDEA_MODERATIONS } from '@endzone/shared/constants/ideas';
import type { IdeaModeration } from '@endzone/shared/types/ideas';

export type IdeaFilter = IdeaModeration;

export const DEFAULT_IDEA_FILTER: IdeaFilter = 'pending';

export function parseIdeaFilter(value: string | string[] | undefined): IdeaFilter {
  return typeof value === 'string' && IDEA_MODERATIONS.some((filter) => filter === value)
    ? (value as IdeaFilter)
    : DEFAULT_IDEA_FILTER;
}
