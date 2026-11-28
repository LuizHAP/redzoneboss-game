import type { SeasonCardFacts } from '@endzone/shared/types/seasonCard';

export interface SeasonCardRow extends SeasonCardFacts {
  id: string;
  userId: string;
  careerId: string;
  seasonId: string;
  createdAt: string;
}

export interface CreateSeasonCardInput {
  userId: string;
  username: string;
  careerId: string;
  seasonId: string;
  teamId: string;
}

export interface CreatedSeasonCard {
  card: SeasonCardRow;
  /** False when the career season already had a card, which is answered as it is. */
  created: boolean;
}
