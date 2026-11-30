import type { BoardIdea } from '@endzone/shared/types/ideas';

export interface IdeasScreenProps {
  ideas: BoardIdea[];
  votedCount: number;
}
