import type { IDEA_MODERATIONS, IDEA_STATUSES } from '../constants/ideas';

export type IdeaStatus = (typeof IDEA_STATUSES)[number];
export type IdeaModeration = (typeof IDEA_MODERATIONS)[number];

// No account id, no email, no avatar: the board is read by every player.
export interface BoardIdea {
  id: string;
  title: string;
  description: string;
  status: IdeaStatus;
  createdAt: string;
  author: string | null;
  votes: number;
  voted: boolean;
}

export interface MyIdea {
  id: string;
  title: string;
  description: string;
  moderation: IdeaModeration;
  declineReason: string | null;
  status: IdeaStatus;
  showUsername: boolean;
  createdAt: string;
  votes: number | null;
}

export interface IdeaQuota {
  used: number;
  limit: number;
  nextSlotAt: string | null;
}

// The admin sees the author's username whatever the author chose for the board.
export interface AdminIdea {
  id: string;
  title: string;
  description: string;
  moderation: IdeaModeration;
  status: IdeaStatus;
  declineReason: string | null;
  showUsername: boolean;
  authorUsername: string;
  createdAt: string;
  votes: number | null;
}

export type IdeaRefusalCode = 'limit_reached' | 'username_not_chosen' | 'vote_unavailable';
