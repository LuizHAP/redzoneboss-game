import type { IdeaQuota } from '@endzone/shared/types/ideas';

export interface NewIdeaScreenProps {
  quota: IdeaQuota;
  username: string;
  usernameChosen: boolean;
}
