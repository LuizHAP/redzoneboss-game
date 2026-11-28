import type { SeasonCardFacts } from '@endzone/shared/types/seasonCard';

export interface OwnSeasonCard {
  id: string;
  year: number;
}

/** `ownerId` stays on the server: the page turns it into `isOwner`. */
export interface PublicSeasonCard {
  id: string;
  ownerId: string;
  facts: SeasonCardFacts;
}
