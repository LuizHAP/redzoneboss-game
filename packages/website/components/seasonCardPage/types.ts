import type { SeasonCardText } from '@endzone/shared/types/seasonCard';

export interface SeasonCardPageProps {
  cardId: string;
  year: number;
  username: string;
  imageAlt: string;
  text: SeasonCardText;
  playHref: string;
  isOwner: boolean;
  signedIn: boolean;
}
