import type { IdeaStatus } from '@endzone/shared/types/ideas';

export type SubmitIdeaResult =
  | { status: 'stored'; ideasThisWeek: number }
  | { status: 'refused'; reason: 'limit_reached'; nextSlotAt: string };

export type IdeaVoteResult =
  | { status: 'changed' | 'unchanged'; voted: boolean; votes: number; ideaStatus: IdeaStatus }
  | { status: 'unavailable' };

export interface SubmitIdeaInput {
  userId: string;
  title: string;
  description: string;
  showUsername: boolean;
}

export interface IdeaVoteInput {
  ideaId: string;
  userId: string;
}
