import type { CareerPosition, FastForwardMark } from '../types';

export interface AdminCareer {
  careerId: string;
  ownerUserId: string;
  ownerUsername: string;
  ownerIsAdmin: boolean;
  teamId: string;
  teamName: string;
  position: CareerPosition;
  mark: FastForwardMark | null;
  held: boolean;
}
