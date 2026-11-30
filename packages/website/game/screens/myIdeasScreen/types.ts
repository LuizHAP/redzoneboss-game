import type { IdeaQuota, MyIdea } from '@endzone/shared/types/ideas';

export interface MyIdeasScreenProps {
  ideas: MyIdea[];
  quota: IdeaQuota;
  username: string;
}
