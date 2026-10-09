import type { HubGame, HubRecord } from '@endzone/shared/types/hub';

export interface ResultLineProps {
  game: HubGame;
  teamId: string;
  record: HubRecord;
}
