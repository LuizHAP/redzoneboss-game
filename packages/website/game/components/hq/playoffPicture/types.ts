import type { HubPlayoffs } from '@endzone/shared/types/hub';

export interface PlayoffPictureProps {
  playoffs: HubPlayoffs;
  teamId: string;
  conference: 'AFC' | 'NFC';
}
